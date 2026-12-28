import { requireNativeModule } from 'expo';

export type CutoutMask = { uri: string; width: number; height: number };
export type CutoutErrorCode = 'ERR_NO_SUBJECT' | 'ERR_CUTOUT_UNAVAILABLE' | 'ERR_CUTOUT_FAILED';

type NativeCutout = {
  createMaskAsync(uri: string, x: number, y: number): Promise<CutoutMask>;
};

const native = requireNativeModule<NativeCutout>('SubjectCutout');

/**
 * Fotoğraftaki nesneyi telefonda bulur; fotoğraf dışarı çıkmaz.
 * Dönen PNG fotoğrafla aynı boydadır: nesne beyaz, gerisi saydam.
 * `point` 0-1 aralığındadır; iOS o noktadaki nesneyi seçer, boşsa hepsini alır.
 */
export function createMaskAsync(uri: string, point = { x: 0.5, y: 0.5 }) {
  return native.createMaskAsync(uri, point.x, point.y);
}
