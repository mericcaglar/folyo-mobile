import type { Motion } from '@/features/draft/store';
import { writeSticker } from '@/shared/files';
import { animateWebp, type WebpFrame } from '@/shared/webp';
import { type Fonts, type Images, loadImages } from './assets';
import { drawSticker, encodeWebp } from './export';
import type { Layer, PhotoLayer } from './layers';

/** WhatsApp hareketli sticker sınırı 500 KB; kap ve yuvarlama için pay bırakılır. */
const MAX_BYTES = 490 * 1024;
const QUALITIES = [80, 60, 45, 30, 18, 8];
const SAMPLES = 3;

const isMoving = (layer: Layer, motion: Motion): layer is PhotoLayer => layer.type === 'photo' && layer.uri === motion.frames[0];
/** Video katmanı silindiyse geriye durağan sticker kalır. */
export const hasMotion = (layers: Layer[], motion: Motion | null): motion is Motion => motion !== null && layers.some((l) => isMoving(l, motion));

/**
 * Süslenmiş sahneyi videonun her karesi için yeniden çizer.
 * Kalite önce birkaç örnek kareden tahmin edilir; sığmazsa kare sayısı yarıya iner.
 */
export async function exportAnimated(layers: Layer[], fonts: Fonts, images: Images, motion: Motion, onProgress: (share: number) => void) {
  const base = layers.find((l) => isMoving(l, motion)) as PhotoLayer;
  const draw = async (uri: string) => {
    const frame = (await loadImages([{ ...base, uri }])).get(uri);
    if (!frame) throw new Error('Video karesi okunamadı');
    try {
      return await drawSticker(layers, fonts, new Map([...images, [base.uri, frame]]));
    } finally {
      frame.dispose();
    }
  };

  for (let step = 1; step <= 4; step *= 2) {
    const uris = motion.frames.filter((_, i) => i % step === 0);
    const samples = await Promise.all(Array.from({ length: Math.min(SAMPLES, uris.length) }, (_, i) => draw(uris[Math.floor((i * uris.length) / SAMPLES)])));
    const guess = (quality: number) => (samples.reduce((sum, image) => sum + encodeWebp(image, quality).length, 0) / samples.length) * uris.length;
    let start = QUALITIES.findIndex((quality) => guess(quality) <= MAX_BYTES);
    samples.forEach((image) => image.dispose());
    if (start < 0) start = QUALITIES.length - 1;

    for (const quality of QUALITIES.slice(start)) {
      const frames: WebpFrame[] = [];
      let total = 0;
      for (const uri of uris) {
        const image = await draw(uri);
        const bytes = encodeWebp(image, quality);
        image.dispose();
        total += bytes.length;
        if (total > MAX_BYTES) break;
        frames.push({ bytes, durationMs: motion.frameMs * step });
        onProgress(frames.length / uris.length);
      }
      if (frames.length < uris.length) continue;
      const file = animateWebp(frames);
      if (file.length <= 500 * 1024) return writeSticker(file, 'webp');
    }
  }
  throw new Error('Video sticker 500 KB sınırına sığmadı');
}
