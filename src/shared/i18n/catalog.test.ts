import { BUNDLED, compile, type Json, merge } from './catalog';

const shape = (json: Json): unknown =>
  Object.fromEntries(Object.entries(json).map(([key, value]) => [
    key,
    typeof value === 'string' ? [...new Set(value.match(/\{\w+\}/g))].sort() : Array.isArray(value) ? value.length : shape(value),
  ]));

test('iki dilde anahtarlar, parametreler ve dizi boyları aynı', () => {
  expect(shape(BUNDLED.en)).toEqual(shape(BUNDLED.tr));
});
test('şablonlar dolar, İngilizcede tekil ayrılır', () => {
  const en = compile(BUNDLED.en);
  expect(en.stickers(1)).toBe('1 sticker');
  expect(en.stickers(3)).toBe('3 stickers');
  expect(en.gotIt('1')).toBe('Added 1 time');
  expect(en.gotIt('12.4K')).toBe('Added 12.4K times');
  expect(compile(BUNDLED.tr).stickersWithSound(5, 2)).toBe('5 sticker, 2 tanesi sesli');
});
test('hiçbir şablon parametresi tanımsız kalmaz', () => {
  for (const json of [BUNDLED.tr, BUNDLED.en]) {
    const all = compile(json) as unknown as Record<string, unknown>;
    for (const value of Object.values(all)) if (typeof value === 'function') expect(value(2, 3, 4)).not.toMatch(/undefined|\{/);
  }
});
test('sunucudan gelen bozuk metin yok sayılır, sağlamı kullanılır', () => {
  const base: Json = { a: 'A', n: '{n} tane', list: ['x', 'y'], group: { b: 'B', c: 'C' } };
  expect(merge(base, { a: 'Yeni', n: 'tane', list: ['x'], group: { b: 5, c: 'Ç' }, extra: 'fazla' }))
    .toEqual({ a: 'Yeni', n: '{n} tane', list: ['x', 'y'], group: { b: 'B', c: 'Ç' } });
  expect(merge(base, null)).toBe(base);
});
