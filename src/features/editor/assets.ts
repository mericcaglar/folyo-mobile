import { Caveat_700Bold } from '@expo-google-fonts/caveat/700Bold';
import { Unbounded_900Black } from '@expo-google-fonts/unbounded/900Black';
import { matchFont, Skia, type SkFont, type SkImage } from '@shopify/react-native-skia';
import { Asset } from 'expo-asset';
import { useEffect, useState } from 'react';

import { faceImage } from '@/shared/characters';
import { TEXT_SIZES, type Layer } from './layers';

export type Fonts = readonly [SkFont, SkFont, SkFont];
export type Images = ReadonlyMap<string, SkImage>;

async function loadData(source: string | number) {
  if (typeof source === 'string') return Skia.Data.fromURI(source);
  const asset = await Asset.fromModule(source).downloadAsync();
  return Skia.Data.fromURI(asset.localUri ?? asset.uri);
}

/** Dosyadan ya da uygulamanın içindeki resimden. */
export const loadPicture = async (source: string | number) => Skia.Image.MakeImageFromEncoded(await loadData(source));

let fonts: Promise<Fonts> | null = null;
export function loadFonts() {
  const load = async (source: number, size: number) => {
    const typeface = Skia.Typeface.MakeFreeTypeFaceFromData(await loadData(source));
    if (!typeface) throw new Error('Font could not be read');
    return Skia.Font(typeface, size);
  };
  fonts ??= Promise.all([
    load(Unbounded_900Black, TEXT_SIZES[0]),
    matchFont({ fontSize: TEXT_SIZES[1], fontWeight: '800' }),
    load(Caveat_700Bold, TEXT_SIZES[2]),
  ]).catch((error) => {
    fonts = null;
    throw error;
  });
  return fonts;
}

export const imageKey = (layer: Layer) =>
  layer.type === 'photo' ? layer.uri : layer.type === 'character' ? `${layer.character}/${layer.face}` : null;

async function loadImage(layer: Layer) {
  if (layer.type === 'text') return null;
  return Skia.Image.MakeImageFromEncoded(await loadData(layer.type === 'photo' ? layer.uri : faceImage(layer.character, layer.face)));
}

export async function loadImages(layers: Layer[]): Promise<Images> {
  const images = new Map<string, SkImage>();
  await Promise.all(
    layers.map(async (layer) => {
      const key = imageKey(layer);
      const image = key ? await loadImage(layer) : null;
      if (key && image) images.set(key, image);
    }),
  );
  return images;
}

export function useEditorAssets(layers: Layer[], onError: () => void) {
  const [ready, setReady] = useState<Fonts | null>(null);
  const [images, setImages] = useState<Images>(new Map());
  const missing = layers.filter((layer) => {
    const key = imageKey(layer);
    return key !== null && !images.has(key);
  });
  const wanted = missing.map(imageKey).join('|');

  useEffect(() => {
    loadFonts().then(setReady, onError);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!wanted) return;
    let live = true;
    loadImages(missing).then((loaded) => {
      if (live) setImages((all) => new Map([...all, ...loaded]));
    }, onError);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted]);

  return { fonts: ready, images };
}
