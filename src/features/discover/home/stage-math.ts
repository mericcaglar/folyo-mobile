/** Sıradaki yerin ortaya uzaklığı; liste halka gibi döner. */
export function wrap(offset: number, count: number) {
  'worklet';
  return ((offset + count / 2) % count + count) % count - count / 2;
}

export const clamp = (value: number, min = 0, max = 1) => {
  'worklet';
  return Math.max(min, Math.min(max, value));
};

/** Sticker'lar bu arayla çıkar; hepsi aynı anda biter gibi durmasın. */
const SPREAD = 0.085;
/** `open` ilerledikçe sıradaki sticker'ın yolu, 0-1. */
export function spillAt(open: number, order: number, total: number) {
  'worklet';
  return clamp(open * (1 + SPREAD * (total - 1)) - order * SPREAD);
}

/** Yerine konmuş sayılan sticker'lar. */
export function landed(open: number, count: number, total: number) {
  'worklet';
  let n = 0;
  while (n < count && spillAt(open, n, total) >= 0.75) n++;
  return n;
}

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
