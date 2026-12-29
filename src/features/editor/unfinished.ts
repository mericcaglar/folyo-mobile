import { useEffect } from 'react';

import { saveDraft } from '@/features/draft/saved';
import { startDraft, useDraft } from '@/features/draft/store';
import { loadFonts, loadImages } from './assets';
import { drawSticker, encodeWebp } from './export';
import { isFilled, type Layer } from './layers';

type Read = () => Layer[] | Promise<Layer[]>;
/** Açık ekrandaki yarım iş. Üstüne başka ekran gelse de durur, ekran kapanınca silinir. */
let read: Read | null = null;

export function useUnfinished(next: Read, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    read = next;
    return () => {
      if (read === next) read = null;
    };
  }, [next, enabled]);
}

/** Taslağın küçük resmi; sticker'ın kendisi değildir. */
export async function drawPreview(layers: Layer[]) {
  const filled = layers.filter(isFilled);
  if (!filled.length) return null;
  const [fonts, images] = await Promise.all([loadFonts(), loadImages(filled)]);
  return encodeWebp(await drawSticker(filled, fonts, images), 80);
}

/**
 * Yarım sticker'ı taslaklara koyar; bir şey koyduysa true döner.
 * O zaman ekranı da kapatılmalıdır: kareleri taslağın klasörüne taşınmıştır.
 */
export async function keepUnfinished() {
  const layers = (await read?.()) ?? [];
  const preview = await drawPreview(layers);
  if (!preview) return false;
  const { motion, savedId } = useDraft.getState();
  await saveDraft(layers, motion, preview, savedId);
  read = null;
  startDraft();
  return true;
}
