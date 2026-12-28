import { clipLength, frameCount, lastStart, startAt, windowWidth } from './trim';

test('kısa video bütünüyle alınır', () => {
  expect([clipLength(2.5), lastStart(2.5), windowWidth(350, 2.5), frameCount(2.5)]).toEqual([2.5, 0, 350, 25]);
  expect(startAt(40, 350, 350, 2.5)).toBe(0);
});

test('pencere şeridin iki ucunda videonun başına ve sonuna denk gelir', () => {
  const width = windowWidth(350, 14);
  expect(width).toBe(100);
  expect([startAt(-5, 350, width, 14), startAt(125, 350, width, 14), startAt(999, 350, width, 14)]).toEqual([0, 5, 10]);
  expect(windowWidth(350, 600)).toBe(52);
});
