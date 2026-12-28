import { File, Paths } from 'expo-file-system';

import { exportSticker } from '@/features/editor/export';
import { loadFonts, loadImages } from '@/features/editor/assets';
import { layerSize } from '@/features/editor/art';
import { type PhotoLayer, PHOTO_SIZE, STAGE, wordLayer } from '@/features/editor/layers';
import { newSticker, type Sticker, usePacks } from '@/features/packs/store';
import { deleteStickerFile } from '@/shared/files';
import type { Job, JobSticker, Style } from './api';

const COLORS: Record<Style, string> = { pelus: '#7FA832', oyuncak: '#295CB7', parlak: '#8A6BFF', yumusak: '#F08CB0' };
export const styleColor = (style: Style) => COLORS[style];

/** Sunucudaki çizim yazısızdır; yazısı burada altına konur. */
async function save({ url, caption, emoji }: JobSticker, language: string): Promise<Sticker> {
  const local = await File.downloadFileAsync(url, new File(Paths.cache, `ai-${Date.now()}.webp`), { idempotent: true });
  try {
    const word = caption.trim().toLocaleUpperCase(language);
    const picture: PhotoLayer = {
      id: 'ai', type: 'photo', uri: local.uri, width: 512, height: 512, edge: 3,
      x: STAGE.width / 2, y: 136, scale: 250 / PHOTO_SIZE, rotation: 0, flipped: false,
    };
    const [fonts, images] = await Promise.all([loadFonts(), loadImages([picture])]);
    if (!images.size) throw new Error('AI çizimi okunamadı');
    const text = wordLayer(word, STAGE.width / 2, 284, 1);
    if (word) text.scale = Math.min(1.1, (STAGE.width - 30) / layerSize(text, fonts).width);
    const file = await exportSticker(word ? [picture, text] : [picture], fonts, images);
    return { ...newSticker(file, [emoji]), ai: true };
  } finally {
    if (local.exists) local.delete();
  }
}

/** Seçilenleri yeni pakete ya da `packId` paketine koyar; paketin kimliğini döner. */
export async function saveJob(job: Job, chosen: JobSticker[], packId: string | null, name: string, language: string, onProgress: (done: number) => void) {
  const stickers: Sticker[] = [];
  try {
    for (const item of chosen) {
      stickers.push(await save(item, language));
      onProgress(stickers.length);
    }
  } catch (error) {
    stickers.forEach((s) => deleteStickerFile(s.file));
    throw error;
  }
  const { createPack, addSticker } = usePacks.getState();
  if (!packId) return createPack(name, styleColor(job.style), stickers);
  stickers.forEach((s) => addSticker(packId, s));
  return packId;
}
