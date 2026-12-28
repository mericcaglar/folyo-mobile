/** Tek kareli WebP dosyalarını yeniden sıkıştırmadan hareketli WebP yapar (RIFF kabı: VP8X, ANIM, ANMF). */
export type WebpFrame = { bytes: Uint8Array; durationMs: number };

const tag = (bytes: Uint8Array, at: number) => String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);
const u24 = (value: number) => [value & 255, (value >> 8) & 255, (value >> 16) & 255];
const u32 = (value: number) => [...u24(value), (value >>> 24) & 255];
const readU24 = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16);
const readU32 = (b: Uint8Array, at: number) => (readU24(b, at) | (b[at + 3] << 24)) >>> 0;

/** Karenin yalnız görüntü parçaları (ALPH, VP8, VP8L) ve boyu. */
function parse(bytes: Uint8Array) {
  if (tag(bytes, 0) !== 'RIFF' || tag(bytes, 8) !== 'WEBP') throw new Error('WebP değil');
  const parts: Uint8Array[] = [];
  let width = 0;
  let height = 0;
  for (let at = 12; at + 8 <= bytes.length; ) {
    const name = tag(bytes, at);
    const size = readU32(bytes, at + 4);
    const data = at + 8;
    const end = data + size + (size & 1);
    if (name === 'ANMF') throw new Error('WebP zaten hareketli');
    if (name === 'VP8 ') {
      width = readU24(bytes, data + 6) & 0x3fff;
      height = (readU24(bytes, data + 8) & 0x3fff);
    } else if (name === 'VP8L') {
      const bits = readU32(bytes, data + 1);
      width = (bits & 0x3fff) + 1;
      height = ((bits >>> 14) & 0x3fff) + 1;
    }
    if (name === 'ALPH' || name === 'VP8 ' || name === 'VP8L') parts.push(bytes.subarray(at, Math.min(end, bytes.length)));
    at = end;
  }
  if (!width || !height) throw new Error('WebP karesi okunamadı');
  return { parts, width, height };
}

const letters = (name: string) => [...name].map((c) => c.charCodeAt(0));

export function animateWebp(frames: WebpFrame[]): Uint8Array {
  const parsed = frames.map((frame) => ({ ...parse(frame.bytes), durationMs: frame.durationMs }));
  const { width, height } = parsed[0];
  const chunks: Uint8Array[] = [
    // 0x10 saydamlık, 0x02 hareket.
    Uint8Array.from([...letters('VP8X'), ...u32(10), 0x12, 0, 0, 0, ...u24(width - 1), ...u24(height - 1)]),
    // Zemin saydam, döngü sonsuz.
    Uint8Array.from([...letters('ANIM'), ...u32(6), 0, 0, 0, 0, 0, 0]),
  ];
  for (const frame of parsed) {
    if (frame.width !== width || frame.height !== height) throw new Error('Kareler aynı boyda değil');
    const size = 16 + frame.parts.reduce((sum, part) => sum + part.length, 0);
    // 0x02: kare öncekinin üstüne karışmaz, yerine geçer.
    chunks.push(Uint8Array.from([...letters('ANMF'), ...u32(size), 0, 0, 0, 0, 0, 0, ...u24(width - 1), ...u24(height - 1), ...u24(frame.durationMs), 0x02]), ...frame.parts);
  }
  const body = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(12 + body);
  out.set([...letters('RIFF'), ...u32(4 + body), ...letters('WEBP')]);
  let at = 12;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}
