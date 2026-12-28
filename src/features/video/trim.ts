/** Sticker en çok 4 saniye sürer. */
export const CLIP = 4;
const FPS = 10;

export const clipLength = (duration: number) => Math.min(CLIP, duration);
export const lastStart = (duration: number) => Math.max(0, duration - CLIP);
export const frameCount = (length: number) => Math.max(2, Math.round(length * FPS));

/** Şeritte seçili parçanın genişliği; uzun videoda parmakla tutulacak kadar geniş kalır. */
export function windowWidth(strip: number, duration: number, least = 52) {
  if (duration <= CLIP) return strip;
  return Math.max(least, (strip * CLIP) / duration);
}
/** Pencerenin soldan uzaklığı ile başlangıç saniyesi arasındaki çeviri. */
export const startAt = (x: number, strip: number, width: number, duration: number) => {
  'worklet';
  return strip <= width ? 0 : (Math.min(Math.max(x, 0), strip - width) / (strip - width)) * Math.max(0, duration - CLIP);
};
