import { exportCharacter } from '@/features/editor/export';
import { MIN_STICKERS, newSticker, type Sticker, usePacks } from './store';

type Target = { packId: string } | { name: string; color: string };

/**
 * Sticker'ları pakete koyar, paketin kimliğini döner.
 * Yeni paket hazır karakterlerle 3'e tamamlanır: WhatsApp en az 3 sticker ister.
 */
export async function saveStickers(stickers: Sticker[], target: Target) {
  const { addSticker, createPack } = usePacks.getState();
  if ('packId' in target) {
    stickers.forEach((sticker) => addSticker(target.packId, sticker));
    return target.packId;
  }
  const gifts = [
    async () => newSticker(await exportCharacter('kalp', 'asik'), ['❤️']),
    async () => newSticker(await exportCharacter('hayalet', 'kahkaha'), ['😂']),
  ].slice(0, Math.max(0, MIN_STICKERS - stickers.length));
  return createPack(target.name, target.color, [...stickers, ...(await Promise.all(gifts.map((make) => make())))]);
}

export const saveSticker = (file: string, emojis: string[], target: Target, kind: Partial<Sticker> = {}) =>
  saveStickers([{ ...newSticker(file, emojis), ...kind }], target);
