import { File } from 'expo-file-system';
import { create } from 'zustand';

import type { Layer } from '@/features/editor/layers';
import type { CharacterId } from '@/shared/characters';
import { deleteStickerFile } from '@/shared/files';
import { forgetDraft, openSaved, type SavedDraft } from './saved';

export type LocalImage = { uri: string; width: number; height: number };

export type Motion = { frames: string[]; frameMs: number; sound: string | null };
type ResultKind = { animated?: boolean; sound?: string; ai?: boolean; origin?: string; /** Belliyse emoji sorulmaz. */ emojis?: string[] };

/** Yapılmakta olan sticker. Ekranlar arasında taşınır; diske ancak "Taslağa koy" ile yazılır. */
type Draft = {
  photo: LocalImage | null;
  /** Kesim bitince dolar; editör alıp boşaltır. */
  cutout: LocalImage | null;
  /** "Yeniden kes"te kesilen katman; yeni katman açılmaz, bunun resmi değişir. */
  recutting: string | null;
  character: CharacterId | null;
  /** Videodan yapılıyorsa kareleri; ilki `cutout` ile aynıdır. */
  motion: Motion | null;
  /** Bitmiş ama henüz pakete girmemiş sticker'ın dosya adı. */
  result: string | null;
  resultKind: ResultKind;
  color: string;
  /** Editörün katmanları: taslaktan dönerken ve çıkış sorulurken dolu. */
  layers: Layer[] | null;
  /** Devam edilen taslak. Kareleri onun klasöründedir, buradan silinmez. */
  savedId: string | null;
};

const EMPTY: Draft = { photo: null, cutout: null, recutting: null, character: null, motion: null, result: null, resultKind: {}, color: '#7A5CFF', layers: null, savedId: null };

export const useDraft = create<Draft>(() => EMPTY);

function dropFrames({ motion, savedId }: Draft) {
  if (!motion || savedId) return;
  for (const uri of [...new Set(motion.frames), motion.sound]) {
    const file = uri ? new File(uri) : null;
    if (file?.exists) file.delete();
  }
}

/** Pakete girmemiş sonucu diskten siler, sahipsiz dosya kalmaz. */
export function setResult(result: string | null, resultKind: ResultKind = {}) {
  const { result: old, resultKind: oldKind } = useDraft.getState();
  if (old && old !== result) {
    deleteStickerFile(old);
    if (oldKind.sound) deleteStickerFile(oldKind.sound);
  }
  useDraft.setState({ result, resultKind });
}

export function startDraft(next: Partial<Omit<Draft, 'result' | 'resultKind'>> = {}) {
  setResult(null);
  dropFrames(useDraft.getState());
  useDraft.setState({ ...EMPTY, ...next });
}

/** Dosya artık pakete ait; silmeden bırakır. */
export function releaseResult() {
  const draft = useDraft.getState();
  dropFrames(draft);
  if (draft.savedId) forgetDraft(draft.savedId);
  useDraft.setState({ result: null, resultKind: {}, motion: null, layers: null, savedId: null });
}

/** Kaydedilmiş taslağa kaldığı yerden devam eder. */
export const resumeDraft = (saved: SavedDraft) => startDraft({ ...openSaved(saved), savedId: saved.id });
