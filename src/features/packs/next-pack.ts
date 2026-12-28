let next: string | null = null;

/** Paketin içindeki artıdan gelince yeni sticker o pakete önerilir. */
export const addNextTo = (packId: string) => {
  next = packId;
};
export const nextPack = () => next;
export const forgetNextPack = () => {
  next = null;
};
