import { drawAsImage, Group, Image, ImageFormat, LinearGradient, Path, RadialGradient, Rect, RoundedRect, type SkFont, type SkImage, Skia, Text, vec } from '@shopify/react-native-skia';

import type { Fonts } from '@/features/editor/assets';
import { writeTemporary } from '@/shared/files';
import { hologram, mix } from '@/shared/theme';
import { BAG_RATIO } from '@/shared/ui/foil-bag';
import { titleLines } from '@/shared/title-lines';

export const CARD = { width: 270, height: 480 };
export const CARD_STYLES = ['color', 'hologram', 'white'] as const;
export type CardStyle = (typeof CARD_STYLES)[number];
export type CardContent = { title: string; color: string; username: string | null; images: SkImage[] };

/** Hikâye boyu: 1080 x 1920. */
const EXPORT_SCALE = 4;
const PADDING = 20;
const HOLOGRAM = [...hologram];

function Line({ text, font, size, x, y, color, align = 'left', width = CARD.width - PADDING * 2 }: {
  text: string; font: SkFont; size: number; x: number; y: number; color: string; align?: 'left' | 'center' | 'right'; width?: number;
}) {
  const full = font.getTextWidth(text);
  const k = Math.min(size / font.getSize(), width / full);
  const shift = align === 'left' ? 0 : align === 'center' ? (full * k) / 2 : full * k;
  return (
    <Group transform={[{ translateX: x - shift }, { translateY: y }, { scale: k }]}>
      <Text text={text} font={font} x={0} y={0} color={color} />
    </Group>
  );
}

function Picture({ image, x, y, size, turn = 0 }: { image: SkImage; x: number; y: number; size: number; turn?: number }) {
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: turn }]}>
      <Image image={image} x={-size / 2} y={-size / 2} width={size} height={size} fit="contain" />
    </Group>
  );
}

function Bag({ content, fonts }: { content: CardContent; fonts: Fonts }) {
  const w = 172;
  const h = w * BAG_RATIO;
  const { color } = content;
  const dark = mix(color, '#000000', 0.42);
  const light = mix(color, '#FFFFFF', 0.42);
  const crimp = Skia.PathBuilder.Make();
  for (let x = 2; x < w; x += 4) crimp.moveTo(x, 1).lineTo(x, 17).moveTo(x, h - 17).lineTo(x, h - 1);
  return (
    <Group transform={[{ translateX: CARD.width / 2 }, { translateY: 256 }, { rotate: 0.087 }, { translateX: -w / 2 }, { translateY: -h / 2 }]}>
      <RoundedRect x={0} y={0} width={w} height={h} r={3}>
        <LinearGradient start={vec(0, 0)} end={vec(w, h * 0.1)} colors={[dark, color, light, color, color, light, dark]} positions={[0, 0.09, 0.17, 0.27, 0.8, 0.92, 1]} />
      </RoundedRect>
      <Path path={crimp.build()} style="stroke" strokeWidth={1.5} color="rgba(255,255,255,0.2)" />
      {content.images[0] && <Picture image={content.images[0]} x={w / 2} y={86} size={126} />}
      <Line text={content.title} font={fonts[0]} size={18} x={w / 2} y={h - 34} width={w - 24} color="#FFFFFF" align="center" />
    </Group>
  );
}

function Ground({ style, color }: { style: CardStyle; color: string }) {
  const { width, height } = CARD;
  return (
    <Rect x={0} y={0} width={width} height={height} color="#F5F5F7">
      {style === 'color' && (
        <RadialGradient c={vec(width / 2, height * 0.42)} r={height * 0.62} colors={[mix(color, '#FFFFFF', 0.3), color, mix(color, '#000000', 0.62)]} positions={[0, 0.55, 1]} />
      )}
      {style === 'hologram' && <LinearGradient start={vec(0, 0)} end={vec(width, height)} colors={HOLOGRAM} />}
    </Rect>
  );
}

/** Kartın kendisi; hem ekrandaki önizleme hem kaydedilen resim bunu çizer. */
export function CardArt({ style, content, fonts }: { style: CardStyle; content: CardContent; fonts: Fonts }) {
  const ink = style === 'color' ? '#FFFFFF' : '#0F0F11';
  const lines = titleLines(content.title);
  const { width, height } = CARD;
  return (
    <Group>
      <Ground style={style} color={content.color} />
      {lines.map((line, i) => <Line key={i} text={line} font={fonts[0]} size={29} x={width / 2} y={52 + i * 31} color={ink} align="center" />)}
      {style === 'color' && content.images[0] && <Picture image={content.images[0]} x={width / 2} y={262} size={218} turn={-0.07} />}
      {style === 'hologram' && <Bag content={content} fonts={fonts} />}
      {style === 'white' && content.images.slice(0, 9).map((image, i) => (
        <Picture key={i} image={image} size={76} x={width / 2 + ((i % 3) - 1) * 82} y={176 + Math.floor(i / 3) * 84} />
      ))}
      {content.username && <Line text={`@${content.username}`} font={fonts[1]} size={13} x={PADDING} y={height - 24} width={140} color={ink} />}
      <Line text="folyo" font={fonts[0]} size={16} x={content.username ? width - PADDING : width / 2} y={height - 24} color={ink} align={content.username ? 'right' : 'center'} />
    </Group>
  );
}

/** Geçici klasöre PNG yazar, adresini döner. */
export async function exportCard(style: CardStyle, content: CardContent, fonts: Fonts) {
  const drawn = await drawAsImage(
    <Group transform={[{ scale: EXPORT_SCALE }]}><CardArt style={style} content={content} fonts={fonts} /></Group>,
    { width: CARD.width * EXPORT_SCALE, height: CARD.height * EXPORT_SCALE },
  );
  const image = drawn?.makeNonTextureImage();
  if (!image) throw new Error('Kart çizilemedi');
  return writeTemporary(image.encodeToBytes(ImageFormat.PNG, 100), 'png');
}
