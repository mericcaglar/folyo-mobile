import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { deleteStickerFile, stickerUri } from '@/shared/files';
import { storage } from '@/shared/storage';

/** `file` yalnız dosya adıdır; iOS güncellemede klasörün tam yolunu değiştirir. */
export type Sticker = {
  id: string; file: string; emojis: string[];
  /** AI çizdi; Keşfet'te "AI ile yapıldı" yazar. */
  ai?: boolean;
  /** Videodan yapılan hareketli sticker. Yalnız WhatsApp alır. */
  animated?: boolean;
  /** Ses dosyasının adı; yalnız WhatsApp çalar. */
  sound?: string;
  /** Keşfet'ten tek tek alındıysa oradaki kimliği; başkasınındır, yeniden paylaşılmaz. */
  origin?: string;
  /** Paketsiz paylaşıldıysa sunucudaki yeri. */
  published?: Published;
};
/** Keşfet'e gönderilenin sunucudaki kimliği ve hangi sticker'ın orada hangisi olduğu. */
export type Published = { id: string; category: string; stickers: Record<string, string> };
export type Pack = {
  id: string; name: string; color: string; stickers: Sticker[]; createdAt: number; updatedAt: number;
  /** WhatsApp'a son eklenişte pakette olan sticker'lar. */
  inWhatsApp?: string[];
  /** Kişi Telegram'a eklediğini söyledi. */
  inTelegram?: boolean;
  /** Keşfet'ten alınan paketin sunucudaki yeri. Bedava paket sınırına girmez. */
  from?: { packId: string; username: string | null };
  /** Paketsiz sticker'ların toplandığı yer. Bedava paket sınırına girmez, bütün olarak Keşfet'e konmaz. */
  singles?: boolean;
  published?: Published;
};

export const MIN_STICKERS = 3;
export const MAX_STICKERS = 30;
const SINGLES_COLOR = '#2CA8D9';

export const isOwn = (pack: Pack) => !pack.from && !pack.singles;
/** İçinde başkasının sticker'ı olan paket kendi adına Keşfet'e konmaz. */
export const hasOthers = (pack: Pack) => pack.stickers.some((s) => s.origin);
/** İçinden sticker çıkarılabilir mi? */
export const canEdit = (pack: Pack) => !pack.from;

/** Poşetin önüne konan sticker. */
export const coverOf = (sticker: Sticker | undefined) => sticker && { uri: stickerUri(sticker.file), moves: sticker.animated };

export const newSticker = (file: string, emojis: string[]): Sticker => ({
  id: Crypto.randomUUID(), file, emojis,
});

function deleteStickerFiles({ file, sound }: Sticker) {
  deleteStickerFile(file);
  if (sound) deleteStickerFile(sound);
}

type PacksState = {
  packs: Pack[];
  createPack: (name: string, color: string, stickers: Sticker[]) => string;
  addSticker: (packId: string, sticker: Sticker) => void;
  deletePack: (packId: string) => void;
  markInWhatsApp: (packId: string) => void;
  markInTelegram: (packId: string) => void;
  /** Paketsiz sticker'ı "Tekliler"e koyar; dolduysa yenisini açar. Paketin kimliğini döner. */
  addSingle: (sticker: Sticker, name: string) => string;
  publishSticker: (packId: string, stickerId: string, published: Published) => void;
  updatePack: (packId: string, next: Partial<Pick<Pack, 'name' | 'color' | 'published'>>) => void;
  removeSticker: (packId: string, stickerId: string) => void;
  saveTaken: (pack: Omit<Pack, 'id' | 'createdAt' | 'updatedAt'>) => string;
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
      addSingle: (sticker, name) => {
        const boxes = get().packs.filter((p) => p.singles);
        const open = boxes.find((p) => p.stickers.length < MAX_STICKERS);
        if (open) {
          get().addSticker(open.id, sticker);
          return open.id;
        }
        const id = get().createPack(boxes.length ? `${name} ${boxes.length + 1}` : name, SINGLES_COLOR, [sticker]);
        set((s) => ({ packs: s.packs.map((p) => (p.id === id ? { ...p, singles: true } : p)) }));
        return id;
      },
      // `updatedAt` değişmez: içerik aynı, WhatsApp'ta güncellenecek bir şey yok.
      publishSticker: (packId, stickerId, published) =>
        set((s) => ({
          packs: s.packs.map((p) =>
            p.id === packId ? { ...p, stickers: p.stickers.map((x) => (x.id === stickerId ? { ...x, published } : x)) } : p,
          ),
        })),
      updatePack: (packId, next) =>
        set((s) => ({ packs: s.packs.map((p) => (p.id === packId ? { ...p, ...next, updatedAt: Date.now() } : p)) })),
      removeSticker: (packId, stickerId) => {
        const gone = get().packs.find((p) => p.id === packId)?.stickers.find((x) => x.id === stickerId);
        if (!gone) return;
        set((s) => ({
          packs: s.packs.map((p) =>
            p.id === packId ? { ...p, stickers: p.stickers.filter((x) => x.id !== stickerId), updatedAt: Date.now() } : p,
          ),
        }));
        deleteStickerFiles(gone);
      },
      // Aynı paket ikinci kez alınınca yerel kimliği korunur; WhatsApp onu güncelleme sayar.
      saveTaken: (pack) => {
        const old = get().packs.find((p) => p.from?.packId === pack.from?.packId);
        const id = old?.id ?? Crypto.randomUUID();
        const now = Date.now();
        const next: Pack = { ...pack, id, inWhatsApp: old?.inWhatsApp, inTelegram: old?.inTelegram, createdAt: old?.createdAt ?? now, updatedAt: now };
        set((s) => ({ packs: [next, ...s.packs.filter((p) => p.id !== id)] }));
        old?.stickers.forEach(deleteStickerFiles);
        return id;
      },
      markInWhatsApp: (packId) =>
        set((s) => ({
          packs: s.packs.map((p) => (p.id === packId ? { ...p, inWhatsApp: p.stickers.map((x) => x.id) } : p)),
        })),
      markInTelegram: (packId) =>
        set((s) => ({ packs: s.packs.map((p) => (p.id === packId ? { ...p, inTelegram: true } : p)) })),
      deletePack: (packId) => {
        const pack = get().packs.find((p) => p.id === packId);
        set((s) => ({ packs: s.packs.filter((p) => p.id !== packId) }));
        pack?.stickers.forEach(deleteStickerFiles);
      },
    }),
    { name: 'packs', storage },
  ),
);
