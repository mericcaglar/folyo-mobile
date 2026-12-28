import { newSticker, type Sticker, usePacks } from './store';

type Target = { packId: string } | { name: string; color: string };

/**
 * Sticker'ları pakete koyar, paketin kimliğini döner.
 * Pakete yalnız kişinin yaptıkları girer; 3'ten azsa ekranlar kaç tane eksik olduğunu söyler.
 */
export function saveStickers(stickers: Sticker[], target: Target) {
  const { addSticker, createPack } = usePacks.getState();
  if ('packId' in target) {
    stickers.forEach((sticker) => addSticker(target.packId, sticker));
    return target.packId;
  }
  return createPack(target.name, target.color, stickers);
}

export const saveSticker = (file: string, emojis: string[], target: Target, kind: Partial<Sticker> = {}) =>
  saveStickers([{ ...newSticker(file, emojis), ...kind }], target);
