import { create } from 'zustand';

import type { CharacterId } from '@/shared/characters';
import { deleteStickerFile } from '@/shared/files';

export type LocalImage = { uri: string; width: number; height: number };

/** Yapılmakta olan sticker. Ekranlar arasında taşınır, diske kaydedilmez. */
type Draft = {
  photo: LocalImage | null;
  /** Kesim bitince dolar; editör alıp boşaltır. */
  cutout: LocalImage | null;
  character: CharacterId | null;
  /** Bitmiş ama henüz pakete girmemiş sticker'ın dosya adı. */
  result: string | null;
  color: string;
};

const EMPTY: Draft = { photo: null, cutout: null, character: null, result: null, color: '#7A5CFF' };

export const useDraft = create<Draft>(() => EMPTY);

/** Pakete girmemiş sonucu diskten siler, sahipsiz dosya kalmaz. */
export function setResult(result: string | null) {
  const old = useDraft.getState().result;
  if (old && old !== result) deleteStickerFile(old);
  useDraft.setState({ result });
}

export function startDraft(next: Partial<Omit<Draft, 'result'>> = {}) {
  setResult(null);
  useDraft.setState({ ...EMPTY, ...next });
}

/** Dosya artık pakete ait; silmeden bırakır. */
export function releaseResult() {
  useDraft.setState({ result: null });
}
