import { animateWebp } from './webp';

const letters = (s: string) => [...s].map((c) => c.charCodeAt(0));
const chunk = (name: string, data: number[]) => [...letters(name), data.length, 0, 0, 0, ...data, ...(data.length % 2 ? [0] : [])];
const file = (...chunks: number[][]) => {
  const body = chunks.flat();
  return Uint8Array.from([...letters('RIFF'), 4 + body.length, 0, 0, 0, ...letters('WEBP'), ...body]);
};
/** 512 x 256 VP8 karesinin başlığı ve tek baytlık verisi. */
const vp8 = chunk('VP8 ', [0, 0, 0, 0x9d, 0x01, 0x2a, 0, 2, 0, 1, 7]);
const text = (b: Uint8Array, at: number) => String.fromCharCode(...b.subarray(at, at + 4));

test('kareleri hareketli WebP kabına koyar', () => {
  const still = file(chunk('ALPH', [1, 2, 3]), vp8);
  const out = animateWebp([{ bytes: still, durationMs: 100 }, { bytes: still, durationMs: 300 }]);
  expect([text(out, 0), text(out, 8), text(out, 12), text(out, 30), text(out, 44)]).toEqual(['RIFF', 'WEBP', 'VP8X', 'ANIM', 'ANMF']);
  expect(out[4] | (out[5] << 8)).toBe(out.length - 8);
  expect([out[24] | (out[25] << 8), out[27] | (out[28] << 8)]).toEqual([511, 255]);
  const size = out[48];
  expect(size).toBe(16 + 12 + 20);
  expect(out[44 + 8 + 12]).toBe(100);
  expect(text(out, 44 + 8 + size)).toBe('ANMF');
  expect(out.length).toBe(44 + (8 + size) * 2);
});

test('farklı boydaki ya da bozuk kareyi almaz', () => {
  const other = file(chunk('VP8 ', [0, 0, 0, 0x9d, 0x01, 0x2a, 0, 1, 0, 1, 7]));
  expect(() => animateWebp([{ bytes: file(vp8), durationMs: 1 }, { bytes: other, durationMs: 1 }])).toThrow();
  expect(() => animateWebp([{ bytes: Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), durationMs: 1 }])).toThrow();
});
