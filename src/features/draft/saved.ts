import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Layer } from '@/features/editor/layers';
import { storage } from '@/shared/storage';
import type { Motion } from './store';

const folder = (id: string) => new Directory(Paths.document, 'drafts', id);
const PREVIEW = 'preview.webp';

/** Resim ve kare adresleri yalnız dosya adıdır; iOS güncellemede klasörün tam yolunu değiştirir. */
export type SavedDraft = { id: string; savedAt: number; layers: Layer[]; motion: Motion | null };

type SavedState = { drafts: SavedDraft[] };
export const useSavedDrafts = create<SavedState>()(persist((): SavedState => ({ drafts: [] }), { name: 'drafts', storage }));

/** Katmanların ve karelerin kullandığı her dosya, birer kez. */
export function filesOf(layers: Layer[], motion: Motion | null) {
  const pictures = layers.flatMap((l) => (l.type === 'photo' ? [l.uri, ...(l.original ? [l.original.uri] : [])] : []));
  return [...new Set([...pictures, ...(motion?.frames ?? []), ...(motion?.sound ? [motion.sound] : [])])];
}

/** Dosya adreslerini değiştirir; gerisi aynı kalır. */
export function withFiles(layers: Layer[], motion: Motion | null, to: (uri: string) => string) {
  return {
    layers: layers.map((l) => (l.type === 'photo' ? { ...l, uri: to(l.uri), original: l.original && { ...l.original, uri: to(l.original.uri) } } : l)),
    motion: motion && { ...motion, frames: motion.frames.map(to), sound: motion.sound && to(motion.sound) },
  };
}

export const draftPreview = (id: string) => new File(folder(id), PREVIEW).uri;

/** Editördeki işi kalıcı klasöre kopyalar. `replaces`: devam edilen eski taslak; yenisi yazılınca silinir. */
export async function saveDraft(layers: Layer[], motion: Motion | null, preview: Uint8Array, replaces: string | null) {
  const id = Crypto.randomUUID();
  const target = folder(id);
  try {
    target.create({ intermediates: true, idempotent: true });
    const names = new Map<string, string>();
    for (const uri of filesOf(layers, motion)) {
      const name = `${names.size}.${uri.split('.').pop()}`;
      await new File(uri).copy(new File(target, name));
      names.set(uri, name);
    }
    await new File(target, PREVIEW).write(preview);
    const saved = { id, savedAt: Date.now(), ...withFiles(layers, motion, (uri) => names.get(uri)!) };
    useSavedDrafts.setState((s) => ({ drafts: [saved, ...s.drafts] }));
  } catch (error) {
    if (target.exists) target.delete();
    throw error;
  }
  if (replaces) forgetDraft(replaces);
}

export function openSaved({ id, layers, motion }: SavedDraft) {
  return withFiles(layers, motion, (name) => new File(folder(id), name).uri);
}

export function forgetDraft(id: string) {
  useSavedDrafts.setState((s) => ({ drafts: s.drafts.filter((d) => d.id !== id) }));
  const target = folder(id);
  if (target.exists) target.delete();
}
