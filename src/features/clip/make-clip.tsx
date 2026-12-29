import { drawAsImage, Group, ImageFormat, RadialGradient, Rect, type SkImage, Skia, Text, vec } from '@shopify/react-native-skia';
import { File } from 'expo-file-system';

import type { Fonts } from '@/features/editor/assets';
import type { Sticker } from '@/features/packs/store';
import { videoTools } from '@/modules/video-tools';
import { stickerUri, writeTemporary } from '@/shared/files';
import { mix } from '@/shared/theme';
import { StickerImage } from '@/shared/ui/sticker-image';

export const CLIP_SIZE = { width: 270, height: 480 };
const SCALE = 8 / 3;
const STILL_FRAMES = 30;
const STILL_MS = 66;
/** Sohbet ve hikâyede bir göz atımlık süre; hareketli sticker bu kadar tekrarlanır. */
const LEAST_SECONDS = 4;
const SIDE = 248;

export type Frame = { image: SkImage; durationMs: number };

/** Durağan sticker tek kare, hareketli olan bütün kareleriyle döner. */
export async function readFrames(sticker: Sticker): Promise<Frame[]> {
  const data = await Skia.Data.fromURI(stickerUri(sticker.file));
  if (!sticker.animated) {
    const image = Skia.Image.MakeImageFromEncoded(data);
    if (!image) throw new Error('Sticker okunamadı');
    return [{ image, durationMs: STILL_MS }];
  }
  const moving = Skia.AnimatedImage.MakeAnimatedImageFromEncoded(data);
  if (!moving) throw new Error('Hareketli sticker okunamadı');
  const frames: Frame[] = [];
  for (let i = 0; i < moving.getFrameCount(); i++) {
    const image = moving.getCurrentFrame();
    if (image) frames.push({ image, durationMs: moving.currentFrameDuration() });
    if (moving.decodeNextFrame() < 0) break;
  }
  if (!frames.length) throw new Error('Hareketli sticker boş');
  return frames;
}

/** `turn` 0-1: durağan sticker'ın hafif salınımının neresinde. */
export function ClipArt({ image, framed, color, fonts, mark, turn }: { image: SkImage; framed?: boolean; color: string; fonts: Fonts; mark: string | null; turn: number }) {
  const { width, height } = CLIP_SIZE;
  const wave = Math.sin(turn * Math.PI * 2);
  const font = fonts[1];
  const k = 14 / font.getSize();
  return (
    <Group>
      <Rect x={0} y={0} width={width} height={height}>
        <RadialGradient c={vec(width / 2, height * 0.52)} r={height * 0.62} colors={[mix(color, '#FFFFFF', 0.3), color, mix(color, '#000000', 0.5)]} positions={[0, 0.55, 1]} />
      </Rect>
      <Group transform={[{ translateX: width / 2 }, { translateY: height / 2 + wave * 7 }, { rotate: wave * 0.05 }]}>
        <StickerImage image={image} framed={framed} size={SIDE} />
      </Group>
      {mark && (
        <Group transform={[{ translateX: width / 2 - (font.getTextWidth(mark) * k) / 2 }, { translateY: height - 26 }, { scale: k }]}>
          <Text text={mark} font={font} x={0} y={0} color="#FFFFFF" />
        </Group>
      )}
    </Group>
  );
}

/** MP4 yapar, geçici dosyanın adresini döner. */
export async function makeClip(sticker: Sticker, frames: Frame[], color: string, fonts: Fonts, mark: string | null, onProgress: (share: number) => void) {
  const still = frames.length === 1;
  const count = still ? STILL_FRAMES : frames.length;
  const size = { width: CLIP_SIZE.width * SCALE, height: CLIP_SIZE.height * SCALE };
  const uris: string[] = [];
  try {
    for (let i = 0; i < count; i++) {
      const drawn = await drawAsImage(
        <Group transform={[{ scale: SCALE }]}><ClipArt image={frames[still ? 0 : i].image} framed={sticker.animated} color={color} fonts={fonts} mark={mark} turn={still ? i / count : 0} /></Group>, size,
      );
      const image = drawn?.makeNonTextureImage();
      if (!image) throw new Error('Video karesi çizilemedi');
      uris.push(await writeTemporary(image.encodeToBytes(ImageFormat.JPEG, 92), 'jpg'));
      image.dispose();
      onProgress((i + 1) / count);
    }
    const frameMs = still ? STILL_MS : Math.max(20, Math.round(frames.reduce((sum, f) => sum + f.durationMs, 0) / count));
    const round = (frameMs * count) / 1000;
    return await videoTools().encodeVideo(uris, frameMs, round * Math.ceil(LEAST_SECONDS / round), sticker.sound ? stickerUri(sticker.sound) : null);
  } finally {
    for (const uri of uris) new File(uri).delete();
  }
}
