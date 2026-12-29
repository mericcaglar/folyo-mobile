import { QueryClient } from '@tanstack/react-query';

import { isRemembered, pack, unpack } from './remember';

jest.mock('expo-sqlite/kv-store', () => ({ __esModule: true, default: {} }));

const page = (id: string) => ({ items: [{ id }], nextCursor: id });
const clients: QueryClient[] = [];
function fresh() {
  const client = new QueryClient();
  clients.push(client);
  return client;
}
afterEach(() => clients.splice(0).forEach((client) => client.clear()));

function filled() {
  const client = fresh();
  client.setQueryData(['feed', 'packs', null], { pages: [page('a'), page('b')], pageParams: [null, 'a'] });
  client.setQueryData(['feed', 'packs', 'koptum'], { pages: [page('c')], pageParams: [null] });
  client.setQueryData(['feed', 'daily'], { pack: null });
  client.setQueryData(['me'], { id: 'gizli' });
  return client;
}

test('yalnız karışık akışlar saklanır', () => {
  expect(isRemembered(['feed', 'following'])).toBe(true);
  expect(isRemembered(['feed', 'packs', 'koptum'])).toBe(false);
  expect(pack(filled())).not.toContain('gizli');
});

test('ilk sayfa geri gelir', () => {
  const next = fresh();
  unpack(next, pack(filled()));
  expect(next.getQueryData(['feed', 'packs', null])).toEqual({ pages: [page('a')], pageParams: [null] });
  expect(next.getQueryData(['feed', 'daily'])).toEqual({ pack: null });
  expect(next.getQueryData(['feed', 'packs', 'koptum'])).toBeUndefined();
});

test('eskiyen ve başka biçimdeki kayıt kullanılmaz', () => {
  const next = fresh();
  unpack(next, pack(filled()), Date.now() + 4 * 24 * 60 * 60_000);
  unpack(next, pack(filled()).replace('"version":1', '"version":0'));
  expect(next.getQueryCache().getAll()).toHaveLength(0);
});
