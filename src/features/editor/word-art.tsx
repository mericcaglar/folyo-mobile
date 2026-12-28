import { Canvas, Group } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';

import { LayerArt, layerSize } from './art';
import { loadFonts, type Fonts } from './assets';
import { wordLayer } from './layers';

/** Sticker'daki konturlu yazının aynısı, tek başına. */
export function WordArt({ text, width, height }: { text: string; width: number; height: number }) {
  const [fonts, setFonts] = useState<Fonts | null>(null);
  useEffect(() => {
    loadFonts().then(setFonts, () => {});
  }, []);
  if (!fonts || !text) return null;
  const layer = wordLayer(text, 0, 0, 1);
  const size = layerSize(layer, fonts);
  const scale = Math.min(1.25, (width - 16) / size.width, height / size.height);
  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Group transform={[{ translateX: width / 2 }, { translateY: height / 2 }, { scale }]}>
        <LayerArt layer={layer} fonts={fonts} images={new Map()} />
      </Group>
    </Canvas>
  );
}
