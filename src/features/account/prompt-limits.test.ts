import { canPrompt } from './prompt-limits';

const at = (hour: number, day = 5) => new Date(2027, 0, day, hour).getTime();
const limits = { perDay: 2, minHoursBetween: 3 };

test('günde en çok iki, arada en az üç saat', () => {
  expect(canPrompt([], at(9), limits)).toBe(true);
  expect(canPrompt([at(9)], at(11), limits)).toBe(false);
  expect(canPrompt([at(9)], at(12), limits)).toBe(true);
  expect(canPrompt([at(9), at(12)], at(20), limits)).toBe(false);
  expect(canPrompt([at(9), at(12)], at(9, 6), limits)).toBe(true);
});
test('gece yarısını geçmek üç saat kuralını bozmaz', () => {
  expect(canPrompt([at(23)], at(1, 6), limits)).toBe(false);
});
test('sıfır ise hiç çıkmaz', () => {
  expect(canPrompt([], at(9), { perDay: 0, minHoursBetween: 0 })).toBe(false);
});
