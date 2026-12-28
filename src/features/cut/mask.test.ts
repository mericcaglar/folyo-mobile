import { activeSteps, contain, type CutStep, visibleBounds } from './mask';

const stroke = (kind: 'lasso' | 'erase' | 'restore'): CutStep => ({ kind, path: '', size: 10 });

test('kement öncesindeki adımları geçersiz kılar', () => {
  const steps = [stroke('lasso'), stroke('erase'), stroke('lasso'), stroke('restore')];
  expect(activeSteps(steps)).toEqual(steps.slice(2));
});

test('görünür alanın sınırını bulur', () => {
  const pixels = new Uint8Array(5 * 4 * 4);
  pixels[(1 * 5 + 2) * 4 + 3] = 255;
  pixels[(3 * 5 + 4) * 4 + 3] = 255;
  expect(visibleBounds(pixels, 5, 4)).toEqual({ x: 2, y: 1, width: 3, height: 3 });
});

test('boş maskede sınır yoktur', () => {
  expect(visibleBounds(new Uint8Array(16), 2, 2)).toBeNull();
});

test('oranı bozmadan sığdırıp ortalar', () => {
  expect(contain(200, 100, 100, 100)).toEqual({ x: 0, y: 25, width: 100, height: 50 });
});
