import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { deleteStickerFile } from '@/shared/files';
import { storage } from '@/shared/storage';

/** `file` yalnız dosya adıdır; iOS güncellemede klasörün tam yolunu değiştirir. */
export type Sticker = { id: string; file: string; emojis: string[] };
export type Pack = {
  id: string; name: string; color: string; stickers: Sticker[]; createdAt: number; updatedAt: number;
};

export const FREE_PACKS = 3;
export const MIN_STICKERS = 3;
export const MAX_STICKERS = 30;

export const newSticker = (file: string, emojis: string[]): Sticker => ({
  id: Crypto.randomUUID(), file, emojis,
});

type PacksState = {
  packs: Pack[];
  createPack: (name: string, color: string, stickers: Sticker[]) => string;
  addSticker: (packId: string, sticker: Sticker) => void;
  deletePack: (packId: string) => void;
};

export const usePacks = create<PacksState>()(
  persist(
    (set, get) => ({
      packs: [],
      createPack: (name, color, stickers) => {
        const id = Crypto.randomUUID();
        const now = Date.now();
        set((s) => ({
          packs: [{ id, name, color, stickers, createdAt: now, updatedAt: now }, ...s.packs],
        }));
        return id;
      },
      addSticker: (packId, sticker) =>
        set((s) => ({
          packs: s.packs.map((p) =>
            p.id === packId
              ? { ...p, stickers: [...p.stickers, sticker], updatedAt: Date.now() }
              : p,
          ),
        })),
      deletePack: (packId) => {
        const pack = get().packs.find((p) => p.id === packId);
        set((s) => ({ packs: s.packs.filter((p) => p.id !== packId) }));
        pack?.stickers.forEach((s) => deleteStickerFile(s.file));
      },
    }),
    { name: 'packs', storage },
  ),
);
