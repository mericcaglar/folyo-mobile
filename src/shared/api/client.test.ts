const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockStore.delete(key),
}));

type Reply = { status: number; body?: object };
const calls: { path: string; auth?: string }[] = [];
let answer: (path: string, auth?: string) => Reply | Promise<Reply>;
const session = (n: number) => ({ accessToken: `a${n}`, refreshToken: `r${n}`, expiresIn: 3600 });

function load() {
  let client!: typeof import('./client');
  jest.isolateModules(() => {
    client = jest.requireActual('./client');
  });
  client.setGuest({ secret: 'x'.repeat(64), locale: 'tr' });
  return client;
}

beforeEach(() => {
  mockStore.clear();
  calls.length = 0;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    const auth = (init.headers as Record<string, string>).Authorization;
    const path = String(url).replace(/^https?:\/\/[^/]+/, '');
    calls.push({ path, auth });
    const { status, body } = await answer(path, auth);
    return { ok: status < 400, status, text: async () => (body ? JSON.stringify(body) : '') };
  }) as typeof fetch;
});

test('ilk istek misafir oturumunu bir kez açar', async () => {
  answer = (path) => ({ status: 200, body: path === '/auth/guest' ? session(1) : { ok: true } });
  const { api } = load();
  await Promise.all([api('/me'), api('/feed/packs')]);
  expect(calls.filter((c) => c.path === '/auth/guest')).toHaveLength(1);
  expect(calls.filter((c) => c.auth === 'Bearer a1')).toHaveLength(2);
});

test('401 gelince bir kez yeniler ve isteği tekrarlar', async () => {
  mockStore.set('folyo.tokens.v1', JSON.stringify({ accessToken: 'a1', refreshToken: 'r1', expiresAt: Date.now() + 9e6 }));
  answer = (path, auth) =>
    path === '/auth/refresh' ? { status: 200, body: session(2) }
      : auth === 'Bearer a2' ? { status: 200, body: { ok: true } } : { status: 401, body: { code: 'unauthorized' } };
  const { api } = load();
  await expect(Promise.all([api('/me'), api('/me')])).resolves.toEqual([{ ok: true }, { ok: true }]);
  expect(calls.filter((c) => c.path === '/auth/refresh')).toHaveLength(1);
});

test('yenileme reddedilirse misafire döner', async () => {
  mockStore.set('folyo.tokens.v1', JSON.stringify({ accessToken: 'a1', refreshToken: 'r1', expiresAt: 0 }));
  answer = (path) =>
    path === '/auth/refresh' ? { status: 401, body: { code: 'invalid_refresh_token' } }
      : { status: 200, body: path === '/auth/guest' ? session(3) : { ok: true } };
  const { api } = load();
  await api('/me');
  expect(calls.map((c) => c.path)).toEqual(['/auth/refresh', '/auth/guest', '/me']);
});

test('internet yokken oturum silinmez', async () => {
  mockStore.set('folyo.tokens.v1', JSON.stringify({ accessToken: 'a1', refreshToken: 'r1', expiresAt: 0 }));
  answer = () => Promise.reject(new TypeError('Network request failed'));
  const { api } = load();
  await expect(api('/me')).rejects.toMatchObject({ name: 'OfflineError' });
  expect(mockStore.has('folyo.tokens.v1')).toBe(true);
});

test('sunucunun hata kodu ekrana ulaşır', async () => {
  answer = (path) =>
    path === '/auth/guest' ? { status: 200, body: session(1) } : { status: 409, body: { code: 'username_taken' } };
  const { api } = load();
  await expect(api('/me', { method: 'PATCH', body: { username: 'x' } })).rejects.toMatchObject({ status: 409, code: 'username_taken' });
});
