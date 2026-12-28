import { drawAsImage, Group, ImageFormat, type SkImage } from '@shopify/react-native-skia';

import type { CharacterId, FaceId } from '@/shared/characters';
import { writeSticker } from '@/shared/files';
import { LayerArt, layerSize, OUTLINE } from './art';
import { loadFonts, loadImages, type Fonts, type Images } from './assets';
import { STAGE, unionBounds, wordLayer, type Layer } from './layers';

/** WhatsApp sticker kuralı: 512 x 512, saydam WebP, en çok 100 KB, kenarda 16 px boşluk. */
const SIDE = 512;
const MARGIN = 16;
const MAX_BYTES = 100 * 1024;
const QUALITIES = [90, 75, 60, 45, 30, 15];

/** Katmanları 512 x 512 kareye ortalayıp çizer. */
export async function drawSticker(layers: Layer[], fonts: Fonts, images: Images): Promise<SkImage> {
  const box = unionBounds(layers.map((l) => ({ ...l, ...layerSize(l, fonts) })), OUTLINE + 1);
  const k = (SIDE - MARGIN * 2) / Math.max(box.width, box.height);
  const x = SIDE / 2 - (box.x + box.width / 2) * k;
  const y = SIDE / 2 - (box.y + box.height / 2) * k;
  const drawn = await drawAsImage(
    <Group transform={[{ translateX: x }, { translateY: y }, { scale: k }]}>
      {layers.map((layer) => (
        <Group key={layer.id} transform={[{ translateX: layer.x }, { translateY: layer.y }, { rotate: layer.rotation }, { scale: layer.scale }]}>
          <LayerArt layer={layer} fonts={fonts} images={images} />
        </Group>
      ))}
    </Group>,
    { width: SIDE, height: SIDE },
  );
  const image = drawn?.makeNonTextureImage();
  if (!image) throw new Error('Sticker could not be drawn');
  return image;
}

export const encodeWebp = (image: SkImage, quality: number) => image.encodeToBytes(ImageFormat.WEBP, quality);

/** Sticker'ı kalıcı klasöre yazar, dosya adını döner. */
export async function exportSticker(layers: Layer[], fonts: Fonts, images: Images) {
  const image = await drawSticker(layers, fonts, images);
  for (const quality of QUALITIES) {
    const bytes = encodeWebp(image, quality);
    if (bytes.length > 0 && bytes.length <= MAX_BYTES) return writeSticker(bytes, 'webp');
  }
  throw new Error('Sticker could not fit in 100 KB');
}

/** Hazır karakter sticker'ı; istenirse altında yazısıyla. */
export async function exportCharacter(character: CharacterId, face: FaceId, word = '') {
  const center = STAGE.width / 2;
  const layer: Layer = { id: character, type: 'character', character, face, x: center, y: 150, scale: 2, rotation: 0, flipped: false };
  const [fonts, images] = await Promise.all([loadFonts(), loadImages([layer])]);
  if (!word) return exportSticker([layer], fonts, images);
  const text = wordLayer(word, center, 268, 1);
  text.scale = Math.min(1.25, (STAGE.width - 30) / layerSize(text, fonts).width);
  return exportSticker([layer, text], fonts, images);
}
