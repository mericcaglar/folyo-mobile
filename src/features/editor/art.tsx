import { BlendColor, Group, Image, Paint, rect, RoundedRect, type SamplingOptions, type SkImage, Text } from '@shopify/react-native-skia';

import { ATLAS_CELL, ATLAS_GRID, atlasCell } from '@/shared/characters';
import { imageKey, type Fonts, type Images } from './assets';
import { CHARACTER_SIZE, contrast, EDGE_COLORS, PHOTO_SIZE, type Layer, type Size, type TextLayer } from './layers';

export const OUTLINE = 4;
const STEPS = 20;
const RING = Array.from({ length: STEPS }, (_, i) => (i / STEPS) * Math.PI * 2);

export function layerSize(layer: Layer, fonts: Fonts): Size {
  if (layer.type === 'character') return { width: CHARACTER_SIZE, height: CHARACTER_SIZE };
  if (layer.type === 'photo') {
    const k = PHOTO_SIZE / Math.max(layer.width, layer.height);
    return { width: layer.width * k, height: layer.height * k };
  }
  const font = fonts[layer.font];
  return { width: font.getTextWidth(layer.text) + 24, height: font.getSize() * 1.25 };
}

function TextArt({ layer, fonts }: { layer: TextLayer; fonts: Fonts }) {
  const font = fonts[layer.font];
  const { width, height } = layerSize(layer, fonts);
  const x = -font.getTextWidth(layer.text) / 2;
  const y = font.getSize() * (layer.font === 2 ? 0.24 : 0.36);
  const common = { font, text: layer.text, x, y };
  if (layer.style === 1) {
    return (
      <Group>
        <RoundedRect x={-width / 2} y={-height / 2} width={width} height={height} r={12} color={layer.color} />
        <Text {...common} color={contrast(layer.color)} />
      </Group>
    );
  }
  return (
    <Group>
      {layer.style === 0 && <Text {...common} style="stroke" strokeWidth={10} strokeJoin="round" color={contrast(layer.color)} />}
      <Text {...common} color={layer.color} />
    </Group>
  );
}

/** Kenarıyla fotoğraf, merkezi (0,0). `sampling` küçük önizlemede kırılmayı önler. */
export function EdgedPhoto({ image, width, height, edge, outline = OUTLINE, sampling }: Size & {
  image: SkImage; edge: string | null; outline?: number; sampling?: SamplingOptions;
}) {
  const photo = <Image image={image} x={-width / 2} y={-height / 2} width={width} height={height} fit="fill" sampling={sampling} />;
  return (
    <Group>
      {edge && (
        <Group layer={<Paint><BlendColor color={edge} mode="srcIn" /></Paint>}>
          {RING.map((angle) => <Group key={angle} transform={[{ translateX: Math.cos(angle) * outline }, { translateY: Math.sin(angle) * outline }]}>{photo}</Group>)}
        </Group>
      )}
      {photo}
    </Group>
  );
}

/** Katmanın kendisi, merkezi (0,0). Hem sahne hem dışa aktarma bunu çizer. */
export function LayerArt({ layer, fonts, images }: { layer: Layer; fonts: Fonts; images: Images }) {
  const flip = layer.flipped ? [{ scaleX: -1 }] : [];
  if (layer.type === 'text') return <Group transform={flip}><TextArt layer={layer} fonts={fonts} /></Group>;

  const image = images.get(imageKey(layer) ?? '');
  if (!image) return null;
  const { width, height } = layerSize(layer, fonts);

  if (layer.type === 'character') {
    const { column, row } = atlasCell(layer.character);
    const k = width / ATLAS_CELL;
    const sheet = ATLAS_CELL * ATLAS_GRID * k;
    return (
      <Group transform={flip} clip={rect(-width / 2, -height / 2, width, height)}>
        <Image image={image} x={-width / 2 - column * width} y={-height / 2 - row * height} width={sheet} height={sheet} fit="fill" />
      </Group>
    );
  }

  return <Group transform={flip}><EdgedPhoto image={image} width={width} height={height} edge={EDGE_COLORS[layer.edge]} /></Group>;
}
