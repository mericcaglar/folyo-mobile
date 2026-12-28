import { requireOptionalNativeModule } from 'expo';

export type FrameOptions = {
  /** Saniye. */
  start: number;
  duration: number;
  count: number;
  /** Uzun kenar, piksel. */
  maxSide: number;
  /** Arka planı her karede siler; kareler PNG olur. */
  cut: boolean;
};
export type Frames = { uris: string[]; width: number; height: number };
export type VideoErrorCode = 'ERR_NO_SUBJECT' | 'ERR_CUTOUT_UNAVAILABLE' | 'ERR_VIDEO';

type NativeVideoTools = {
  extractFrames(uri: string, options: FrameOptions): Promise<Frames>;
  /** Videoda ses yoksa ya da alınamıyorsa null. */
  extractAudio(uri: string, start: number, duration: number): Promise<string | null>;
  /** Kareleri sırayla, `seconds` dolana kadar döndürerek MP4 yapar. */
  encodeVideo(frames: string[], frameMs: number, seconds: number, audioUri: string | null): Promise<string>;
};

const native = requireOptionalNativeModule<NativeVideoTools>('VideoTools');

export function videoTools(): NativeVideoTools {
  if (!native) throw new Error('VideoTools bu derlemede yok; uygulamayı yeniden derle');
  return native;
}
