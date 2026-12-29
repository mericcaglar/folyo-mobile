import { drawAsImage, Group, Image, ImageFormat, LinearGradient, RadialGradient, Rect, type SkFont, type SkImage, Text, vec } from '@shopify/react-native-skia';

import type { Fonts } from '@/features/editor/assets';
import { writeTemporary } from '@/shared/files';
import { hologram, mix } from '@/shared/theme';
import { BAG_RATIO } from '@/shared/ui/foil-bag';
import { StickerImage } from '@/shared/ui/sticker-image';
import { titleLines } from '@/shared/title-lines';

export const CARD = { width: 270, height: 480 };
export const CARD_STYLES = ['color', 'hologram', 'white'] as const;
export type CardStyle = (typeof CARD_STYLES)[number];
/** `framed`: videodan gelen kare. */
export type CardPicture = { image: SkImage; framed?: boolean };
export type CardContent = { title: string; color: string; username: string | null; images: CardPicture[]; /** Paketin folyosu. */ foil: SkImage | null };

/** Hikâye boyu: 1080 x 1920. */
const EXPORT_SCALE = 4;
const PADDING = 20;
const HOLOGRAM = [...hologram];

function Line({ text, font, size, x, y, color, align = 'left', width = CARD.width - PADDING * 2, outline }: {
  text: string; font: SkFont; size: number; x: number; y: number; color: string; align?: 'left' | 'center' | 'right'; width?: number; outline?: string;
}) {
  const full = font.getTextWidth(text);
  const k = Math.min(size / font.getSize(), width / full);
  const shift = align === 'left' ? 0 : align === 'center' ? (full * k) / 2 : full * k;
  return (
    <Group transform={[{ translateX: x - shift }, { translateY: y }, { scale: k }]}>
      {outline && <Text text={text} font={font} x={0} y={0} color={outline} style="stroke" strokeWidth={font.getSize() * 0.27} strokeJoin="round" />}
      <Text text={text} font={font} x={0} y={0} color={color} />
    </Group>
  );
}

function Picture({ picture, x, y, size, turn = 0 }: { picture: CardPicture; x: number; y: number; size: number; turn?: number }) {
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: turn }]}><StickerImage {...picture} size={size} /></Group>
  );
}

function Bag({ content, fonts }: { content: CardContent; fonts: Fonts }) {
  const w = 172;
  const h = w * BAG_RATIO;
  return (
    <Group transform={[{ translateX: CARD.width / 2 }, { translateY: 256 }, { rotate: 0.087 }, { translateX: -w / 2 }, { translateY: -h / 2 }]}>
      {content.foil && <Image image={content.foil} x={0} y={0} width={w} height={h} fit="fill" />}
      {content.images[0] && <Picture picture={content.images[0]} x={w / 2} y={h * 0.1 + w * 0.4} size={w * 0.76} />}
      <Line text={content.title} font={fonts[0]} size={20} x={w / 2} y={h * 0.83} width={w - 26} color="#FFFFFF" outline={mix(content.color, '#000000', 0.72)} align="center" />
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
      {style === 'color' && content.images[0] && <Picture picture={content.images[0]} x={width / 2} y={262} size={218} turn={-0.07} />}
      {style === 'hologram' && <Bag content={content} fonts={fonts} />}
      {style === 'white' && content.images.slice(0, 9).map((picture, i) => (
        <Picture key={i} picture={picture} size={76} x={width / 2 + ((i % 3) - 1) * 82} y={176 + Math.floor(i / 3) * 84} />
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
