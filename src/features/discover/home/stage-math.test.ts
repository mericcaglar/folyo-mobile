import { landed, restingAt, spillAt, tears, wrap } from './stage-math';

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

test('sticker\'lar sırayla yerine konar', () => {
  expect(spillAt(0, 0, 8)).toBe(0);
  expect(spillAt(1, 7, 8)).toBeCloseTo(1);
  expect(landed(0, 8, 8)).toBe(0);
  expect(landed(0.5, 8, 8)).toBe(1);
  expect(landed(1, 8, 8)).toBe(8);
  expect(landed(1, 3, 8)).toBe(3);
});

test('yırtma eşiği', () => {
  expect(tears(0.7, 0)).toBe(true);
  expect(tears(0.4, 0)).toBe(false);
  expect(tears(0.4, 1200)).toBe(true);
});
