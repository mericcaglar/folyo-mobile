import { clampCenter, clampScale, type History, hitTest, type Layer, record, redo, snapRotation, undo, unionBounds } from './layers';

const box = (id: string, x: number, extra = {}) => ({ id, x, y: 100, scale: 1, rotation: 0, width: 100, height: 50, ...extra });

test('üst üste binen katmanlardan en üsttekini seçer', () => {
  expect(hitTest([box('alt', 100), box('ust', 120)], 110, 100)?.id).toBe('ust');
  expect(hitTest([box('alt', 100)], 300, 300)).toBeNull();
});

test('dönmüş katmana kendi ekseninde dokunulur', () => {
  const turned = [box('a', 100, { rotation: Math.PI / 2 })];
  expect(hitTest(turned, 100, 145)?.id).toBe('a');
  expect(hitTest(turned, 145, 100)).toBeNull();
});

test('dönmüş kutunun sınırı yer değiştirir', () => {
  const bounds = unionBounds([box('a', 100, { rotation: Math.PI / 2 })], 0);
  expect(bounds.width).toBeCloseTo(50);
  expect(bounds.height).toBeCloseTo(100);
});

test('ölçek sınırlanır, düze yakın açı oturur', () => {
  expect(clampScale(9)).toBe(3);
  expect(clampScale(0.1)).toBe(0.3);
  expect(snapRotation(0.05)).toBe(0);
  expect(snapRotation(0.2)).toBe(0.2);
});

test('katmanın merkezi sahnede kalır', () => {
  expect(clampCenter(-40, 900)).toEqual({ x: 0, y: 372 });
  expect(clampCenter(175, 186)).toEqual({ x: 175, y: 186 });
});

test('geri al ve ileri al aynı duruma döner, yeni adım ileriyi siler', () => {
  const [a, b, c] = [[], [], []] as Layer[][];
  const start: History = { past: [], now: a, future: [] };
  const two = record(start, b);
  expect(undo(two).now).toBe(a);
  expect(redo(undo(two)).now).toBe(b);
  expect(record(undo(two), c).future).toHaveLength(0);
  expect(undo(start)).toBe(start);
});
