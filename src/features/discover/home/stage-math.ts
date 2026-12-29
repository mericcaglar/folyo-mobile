/** Sıradaki yerin ortaya uzaklığı; liste halka gibi döner. */
export function wrap(offset: number, count: number) {
  'worklet';
  return ((offset + count / 2) % count + count) % count - count / 2;
}

export const clamp = (value: number, min = 0, max = 1) => {
  'worklet';
  return Math.max(min, Math.min(max, value));
};

/** Yırtma bırakılınca kendi tamamlansın mı? Hızlı çekiş yarı yoldan da yeter. */
export function tears(progress: number, velocity: number) {
  'worklet';
  return progress > 0.62 || (progress > 0.3 && velocity > 900);
}

/** Bırakınca hangi pakette durur; bir çekişte en çok bir paket geçilir. */
export function restingAt(start: number, now: number, velocity: number) {
  'worklet';
  const moved = now - start - velocity * 0.0006;
  return Math.round(start) + (moved > 0.28 ? 1 : moved < -0.28 ? -1 : 0);
}
