import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import {
  cancelAnimation, Easing, type EasingFunction, type EasingFunctionFactory, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';

type Loop = {
  /** `from`dan 1'e bir gidişin süresi, ms. */
  duration: number;
  easing?: EasingFunction | EasingFunctionFactory;
  /** Gidip gelir; yoksa sona varınca baştan başlar. */
  reverse?: boolean;
  /** Yalnız ilk başlangıçtan önce beklenir. */
  delay?: number;
  from?: number;
  paused?: boolean;
};

/**
 * `from` ile 1 arasında hiç durmadan dönen değer. Ekran arkada kalınca durur, dönünce kaldığı yerden sürer:
 * sekmeler arkada açık kalır, orada dönen her döngü ekranı boşuna yeniden çizdirir. Hareket azaltılmışsa `from`da kalır.
 */
export function useLoop({ duration, easing = Easing.inOut(Easing.sin), reverse = false, delay = 0, from = 0, paused = false }: Loop) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const value = useSharedValue(from);
  const runs = !still && focused && !paused;
  useEffect(() => {
    if (!runs) return;
    const now = value.get();
    const left = (1 - now) / (1 - from);
    // withRepeat başladığı değeri uç sayar; yarıdan sürerken önce sona varılır, yoksa salınım daralırdı.
    const finish = withTiming(1, { duration: duration * left, easing });
    const loop = reverse
      ? withSequence(finish, withRepeat(withTiming(from, { duration, easing }), -1, true))
      : withSequence(finish, withTiming(from, { duration: 0 }), withRepeat(withTiming(1, { duration, easing }), -1));
    value.set(now === from && delay > 0 ? withDelay(delay, loop) : loop);
    return () => cancelAnimation(value);
    // Easing her çizimde yeni nesne olabilir; değişmesi döngüyü baştan başlatmasın.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runs, duration, reverse, delay, from, value]);
  return value;
}
