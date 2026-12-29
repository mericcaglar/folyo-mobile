import { restingAt, tears, wrap } from './stage-math';

test('halka: son paket ilkinin solundadır', () => {
  expect(wrap(6 - 0, 7)).toBe(-1);
  expect(wrap(0 - 7, 7)).toBe(0);
  expect(wrap(0 - -1, 7)).toBe(1);
});

test('bir çekişte en çok bir paket geçilir', () => {
  expect(restingAt(2, 2.1, 0)).toBe(2);
  expect(restingAt(2, 2.4, 0)).toBe(3);
  expect(restingAt(2, 3.9, -4000)).toBe(3);
  // Kısa ama hızlı sola çekiş sonrakine geçer.
  expect(restingAt(2, 2.05, -900)).toBe(3);
  expect(restingAt(2, 1.95, 900)).toBe(1);
});

test('yırtma eşiği', () => {
  expect(tears(0.7, 0)).toBe(true);
  expect(tears(0.4, 0)).toBe(false);
  expect(tears(0.4, 1200)).toBe(true);
});
