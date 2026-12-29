import { countNew } from './new-packs';

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString();
const since = Date.parse(at(10));

test('yalnız son yenilemeden sonra yayınlanan paket yenidir', () => {
  const before = [{ id: 'a', publishedAt: at(1) }];
  const after = [...before, { id: 'b', publishedAt: at(12) }, { id: 'b', publishedAt: at(12) }, { id: 'eski', publishedAt: at(2) }, { id: 'c' }];
  expect(countNew(before, after, since)).toBe(1);
  expect(countNew(before, before, since)).toBe(0);
});
