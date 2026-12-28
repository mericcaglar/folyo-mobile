import { ago, compact, dayGroup } from './format';

test('sayıları iki dilde kısaltır', () => {
  expect(compact(999, 'tr')).toBe('999');
  expect(compact(12_400, 'tr')).toBe('12,4 B');
  expect(compact(48_000, 'en')).toBe('48K');
  expect(compact(999_999, 'tr')).toBe('999 B');
  expect(compact(1_250_000, 'en')).toBe('1.2M');
});

test('geçen süreyi kısa yazar', () => {
  const now = Date.parse('2026-12-28T12:00:00Z');
  expect(ago('2026-12-28T11:59:50Z', 'tr', now)).toBe('1 dk');
  expect(ago('2026-12-28T09:00:00Z', 'en', now)).toBe('3h');
  expect(ago('2026-12-26T09:00:00Z', 'tr', now)).toBe('2 gün');
});

test('bildirimler bugün, bu hafta ve daha eski diye ayrılır', () => {
  const now = new Date(2026, 11, 28, 10);
  expect(dayGroup(new Date(2026, 11, 28, 0, 5).toISOString(), now)).toBe('today');
  expect(dayGroup(new Date(2026, 11, 27, 23).toISOString(), now)).toBe('week');
  expect(dayGroup(new Date(2026, 11, 20).toISOString(), now)).toBe('older');
});
