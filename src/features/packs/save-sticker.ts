import { exportCharacter } from '@/features/editor/export';
import { newSticker, usePacks } from './store';

type Target = { packId: string } | { name: string; color: string };

/**
 * Sticker'ı pakete koyar, paketin kimliğini döner.
 * Yeni paket iki hazır karakterle başlar: WhatsApp en az 3 sticker ister.
 */
export async function saveSticker(file: string, emojis: string[], target: Target) {
  const sticker = newSticker(file, emojis);
  const { addSticker, createPack } = usePacks.getState();
  if ('packId' in target) {
    addSticker(target.packId, sticker);
    return target.packId;
  }
  const gifts = await Promise.all([exportCharacter('kalp', 'asik'), exportCharacter('hayalet', 'kahkaha')]);
  return createPack(target.name, target.color, [sticker, newSticker(gifts[0], ['❤️']), newSticker(gifts[1], ['😂'])]);
}
