import { Easing, FadeInUp, FadeOutUp, Keyframe } from 'react-native-reanimated';

/**
 * Uygulamanın hareket dili: hızlı başlar, yumuşak durur, hedefini hiç aşmaz.
 * Yay (withSpring, springify) yalnız parmakla sürüklenen şeyde ve `dampingRatio: 1` ile kullanılır.
 */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

export const PRESS = { duration: 120, easing: EASE_OUT };
export const MOVE = { duration: 200, easing: EASE_IN_OUT };

/** Karakter, poşet gibi tek parça girişler. */
export const appear = (delay = 0) =>
  new Keyframe({
    0: { opacity: 0, transform: [{ translateY: 10 }, { scale: 0.95 }] },
    100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: EASE_OUT },
  }).duration(280).delay(delay);

/** Yukarıdan inen bildirim ve uyarılar. */
export const dropIn = (delay = 0) => FadeInUp.duration(260).easing(EASE_OUT).delay(delay);
export const liftOut = FadeOutUp.duration(160).easing(EASE_OUT);
