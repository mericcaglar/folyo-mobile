import { Skia } from '@shopify/react-native-skia';
import { useState } from 'react';

import type { LocalImage } from '@/features/draft/store';
import { createMaskAsync } from '@/modules/subject-cutout';
import { haptic } from '@/shared/haptics';
import type { CutStep, Stroke } from './mask';

export type Tool = 'auto' | Stroke['kind'];
export type Hint = 'idle' | 'cutting' | 'notFound' | 'unavailable' | Tool;

const HISTORY = 14;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Kesimin durumu: adımlar, geri/ileri al, seçili araç ve kullanıcıya söylenecek ipucu. */
export function useCut(source: LocalImage | null) {
  const [steps, setSteps] = useState<CutStep[]>([]);
  const [undone, setUndone] = useState<CutStep[]>([]);
  const [tool, setTool] = useState<Tool>('auto');
  const [hint, setHint] = useState<Hint>('idle');

  const push = (step: CutStep) => {
    setSteps((all) => [...all, step].slice(-HISTORY));
    setUndone([]);
  };

  const choose = (next: Tool) => {
    setTool(next);
    setHint(next);
  };

  const addStroke = (stroke: Stroke) => {
    push(stroke);
    if (stroke.kind === 'lasso') choose('erase');
  };

  /** `x` ve `y` fotoğraf içinde 0-1. */
  const autoCut = async (x: number, y: number) => {
    if (!source || hint === 'cutting') return;
    setHint('cutting');
    try {
      const result = await createMaskAsync(source.uri, { x: clamp(x), y: clamp(y) });
      const mask = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(result.uri));
      if (!mask) throw new Error('Mask could not be decoded');
      push({ kind: 'auto', mask });
      choose('auto');
      haptic.cut();
    } catch (error) {
      if (__DEV__) console.warn('Otomatik kesim olmadı:', error);
      setTool('lasso');
      setHint((error as { code?: string }).code === 'ERR_NO_SUBJECT' ? 'notFound' : 'unavailable');
      haptic.warning();
    }
  };

  const undo = () => {
    const last = steps.at(-1);
    if (!last) return;
    setSteps(steps.slice(0, -1));
    setUndone([...undone, last]);
  };

  const redo = () => {
    const last = undone.at(-1);
    if (!last) return;
    setUndone(undone.slice(0, -1));
    setSteps([...steps, last]);
  };

  const reset = () => {
    setSteps([]);
    setUndone([]);
    choose('auto');
    setHint('idle');
  };

  return {
    reset, steps, tool, hint, choose, addStroke, autoCut, undo, redo,
    cutting: hint === 'cutting',
    canUndo: steps.length > 0,
    canRedo: undone.length > 0,
    started: steps.length > 0 || undone.length > 0 || hint !== 'idle',
  };
}
