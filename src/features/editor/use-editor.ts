import * as Crypto from 'expo-crypto';
import { useState } from 'react';

import type { LocalImage } from '@/features/draft/store';
import type { CharacterId } from '@/shared/characters';
import { clampCenter, type History, type Layer, type PhotoLayer, type Placement, record, redo, STAGE, undo } from './layers';

type LayerPatch = Partial<Omit<Layer, 'id' | 'type'>> & Record<string, unknown>;

const base = (offset = 0) => ({
  id: Crypto.randomUUID(), x: STAGE.width / 2 + offset, y: STAGE.height / 2 + offset, scale: 1, rotation: 0, flipped: false,
});

export const photoLayer = (image: LocalImage, original?: LocalImage | null): PhotoLayer => ({
  ...base(), type: 'photo', ...image, edge: 0, original: original ?? undefined,
});
export const characterLayer = (character: CharacterId, scale = 1): Layer => ({
  ...base(), scale, type: 'character', character, face: 'gulen',
});
export const textLayer = (text: string): Layer => ({
  ...base(), y: STAGE.height - 62, type: 'text', text, color: '#FFFFFF', font: 0, style: 0,
});

/** Katmanlar, seçim ve geçmiş. Çizimden ve jestlerden habersizdir. */
export function useEditor(initial: () => Layer[]) {
  const [history, setHistory] = useState<History>(() => ({ past: [], now: initial(), future: [] }));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const layers = history.now;
  const selected = layers.find((l) => l.id === selectedId) ?? null;

  const change = (update: (layers: Layer[]) => Layer[]) => setHistory((h) => record(h, update(h.now)));
  const patch = (id: string, next: LayerPatch) =>
    change((all) => all.map((l) => (l.id === id ? ({ ...l, ...next } as Layer) : l)));
  const add = (layer: Layer) => {
    change((all) => [...all, layer]);
    setSelectedId(layer.id);
  };

  return {
    layers, selected, select: setSelectedId, patch,
    addPhoto: (image: LocalImage, original: LocalImage | null) => add(photoLayer(image, original)),
    /** Yeri, boyu ve kenarı kalır; yalnız resmi değişir. */
    replacePhoto: (id: string, image: LocalImage, original: LocalImage | null) => patch(id, { ...image, original: original ?? undefined }),
    addCharacter: (id: CharacterId) => add(characterLayer(id)),
    addText: (text: string) => add(textLayer(text)),
    place: (id: string, placement: Placement) => patch(id, placement),
    remove: (id: string) => {
      change((all) => all.filter((l) => l.id !== id));
      setSelectedId(null);
    },
    duplicate: (layer: Layer) => add({ ...layer, id: Crypto.randomUUID(), ...clampCenter(layer.x + 18, layer.y + 18) }),
    toFront: (id: string) => change((all) => [...all.filter((l) => l.id !== id), ...all.filter((l) => l.id === id)]),
    undo: () => setHistory(undo),
    redo: () => setHistory(redo),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}

export type Editor = ReturnType<typeof useEditor>;
