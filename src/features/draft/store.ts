import { File } from 'expo-file-system';
import { create } from 'zustand';

import type { CharacterId } from '@/shared/characters';
import { deleteStickerFile } from '@/shared/files';

export type LocalImage = { uri: string; width: number; height: number };

export type Motion = { frames: string[]; frameMs: number; sound: string | null };
type ResultKind = { animated?: boolean; sound?: string; ai?: boolean; origin?: string; /** Belliyse emoji sorulmaz. */ emojis?: string[] };

/** Yapılmakta olan sticker. Ekranlar arasında taşınır, diske kaydedilmez. */
type Draft = {
  photo: LocalImage | null;
  /** Kesim bitince dolar; editör alıp boşaltır. */
  cutout: LocalImage | null;
  character: CharacterId | null;
  /** Videodan yapılıyorsa kareleri; ilki `cutout` ile aynıdır. */
  motion: Motion | null;
  /** Bitmiş ama henüz pakete girmemiş sticker'ın dosya adı. */
  result: string | null;
  resultKind: ResultKind;
  color: string;
};

const EMPTY: Draft = { photo: null, cutout: null, character: null, motion: null, result: null, resultKind: {}, color: '#7A5CFF' };

export const useDraft = create<Draft>(() => EMPTY);

function dropFrames(motion: Motion | null) {
  if (!motion) return;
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
  dropFrames(useDraft.getState().motion);
  useDraft.setState({ ...EMPTY, ...next });
}

/** Dosya artık pakete ait; silmeden bırakır. */
export function releaseResult() {
  dropFrames(useDraft.getState().motion);
  useDraft.setState({ result: null, resultKind: {}, motion: null });
}
