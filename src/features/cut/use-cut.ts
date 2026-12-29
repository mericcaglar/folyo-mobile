import { Skia, type SkImage } from '@shopify/react-native-skia';
import { useRef, useState } from 'react';

import type { LocalImage } from '@/features/draft/store';
import { createMaskAsync } from '@/modules/subject-cutout';
import { haptic } from '@/shared/haptics';
import type { CutStep, Stroke } from './mask';

export type Tool = 'auto' | Stroke['kind'];
export type CutFailure = 'notFound' | 'unavailable';
export type Hint = 'idle' | 'cutting' | CutFailure | Tool;

const HISTORY = 14;
/** Kısa dokunuşta kesim başlamasın. */
const EARLY = 120;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export const failureOf = (error: unknown): CutFailure => ((error as { code?: string }).code === 'ERR_NO_SUBJECT' ? 'notFound' : 'unavailable');

async function findMask(uri: string, x: number, y: number) {
  const result = await createMaskAsync(uri, { x: clamp(x), y: clamp(y) });
  const mask = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(result.uri));
  if (!mask) throw new Error('Mask could not be decoded');
  return mask;
}

/** Kesimin durumu: adımlar, geri/ileri al, seçili araç ve kullanıcıya söylenecek ipucu. `failure`: kesim başka yerde denendi, olmadı. */
export function useCut(source: LocalImage | null, failure?: CutFailure) {
  const [steps, setSteps] = useState<CutStep[]>([]);
  const [undone, setUndone] = useState<CutStep[]>([]);
  const [tool, setTool] = useState<Tool>(failure ? 'lasso' : 'auto');
  const [hint, setHint] = useState<Hint>(failure ?? 'idle');
  const [holding, setHolding] = useState(false);
  /** Parmak dururken bulunan maske; süre dolunca kesim olur. */
  const [ghost, setGhost] = useState<SkImage | null>(null);
  const early = useRef<{ timer: ReturnType<typeof setTimeout>; mask: Promise<SkImage> | null } | null>(null);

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
    if (stroke.kind !== 'lasso') return;
    haptic.cut();
    choose('erase');
  };

  /** Parmak kalkınca ya da kesim bitince. */
  const release = () => {
    if (early.current) clearTimeout(early.current.timer);
    early.current = null;
    setGhost(null);
    setHolding(false);
  };

  /** Parmak dokundu: maske önceden aranır ki kontur parmak dururken belirsin. */
  const press = (x: number, y: number) => {
    if (!source || hint === 'cutting') return;
    release();
    setHolding(true);
    const turn: NonNullable<typeof early.current> = {
      mask: null,
      timer: setTimeout(() => {
        turn.mask = findMask(source.uri, x, y);
        turn.mask.then((mask) => early.current === turn && setGhost(mask), () => {});
      }, EARLY),
    };
    early.current = turn;
  };

  /** `x` ve `y` fotoğraf içinde 0-1. */
  const autoCut = async (x: number, y: number) => {
    if (!source || hint === 'cutting') return;
    setHint('cutting');
    try {
      const mask = await (early.current?.mask ?? findMask(source.uri, x, y));
      push({ kind: 'auto', mask });
      choose('auto');
      haptic.cut();
    } catch (error) {
      if (__DEV__) console.warn('Otomatik kesim olmadı:', error);
      setTool('lasso');
      setHint(failureOf(error));
      haptic.warning();
    }
    release();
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
    reset, steps, tool, hint: holding ? ('cutting' as const) : hint, ghost, press, release, choose, addStroke, autoCut, undo, redo,
    cutting: hint === 'cutting',
    canUndo: steps.length > 0,
    canRedo: undone.length > 0,
    started: steps.length > 0 || undone.length > 0 || hint !== 'idle',
  };
}
