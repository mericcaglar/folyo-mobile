import { dehydrate, type DehydratedState, hydrate, type InfiniteData, type QueryClient, type QueryKey } from '@tanstack/react-query';
import Storage from 'expo-sqlite/kv-store';

/** Biçim değişirse artar; eski kayıt okunmaz. */
const VERSION = 1;
const NAME = 'last-feed';
const MAX_AGE = 3 * 24 * 60 * 60_000;
const SAVE_AFTER = 1500;

/** Açılışta ilk görünenler: karışık akışlar ve günün paketi. Ruh haline göre süzülenler saklanmaz. */
export const isRemembered = (key: QueryKey) => key[0] === 'feed' && (key[2] ?? null) === null;

/** Uzun kaydırılan listenin yalnız ilk sayfası saklanır. */
const firstPage = (data: unknown) => {
  const list = data as Partial<InfiniteData<unknown>> | undefined;
  return list?.pages && list.pageParams ? { pages: list.pages.slice(0, 1), pageParams: list.pageParams.slice(0, 1) } : data;
};

export function pack(client: QueryClient): string {
  const state = dehydrate(client, { shouldDehydrateQuery: (query) => query.state.status === 'success' && isRemembered(query.queryKey) });
  const queries = state.queries.map((query) => ({ ...query, state: { ...query.state, data: firstPage(query.state.data) } }));
  return JSON.stringify({ version: VERSION, state: { mutations: [], queries } });
}

export function unpack(client: QueryClient, saved: string | null, now = Date.now()) {
  if (!saved) return;
  const { version, state } = JSON.parse(saved) as { version: number; state: DehydratedState };
  if (version !== VERSION) return;
  hydrate(client, { ...state, queries: state.queries.filter((query) => now - query.state.dataUpdatedAt < MAX_AGE) });
}

/** Son görülen Keşfet'i geri getirir ve değiştikçe saklar. Açılışta boş ekran yerine o durur, yenisi arkada iner. */
export function rememberFeed(client: QueryClient) {
  try {
    unpack(client, Storage.getItemSync(NAME));
  } catch (error) {
    // Bozuk kayıt açılışı durdurmasın.
    console.warn('Saklanan akış okunamadı', error);
    Storage.removeItemSync(NAME);
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  client.getQueryCache().subscribe((event) => {
    if (!isRemembered(event.query.queryKey)) return;
    // Hesap değişince sorgular silinir; öncekinin akışı da kalmasın.
    if (event.type === 'removed') {
      clearTimeout(timer);
      Storage.removeItemSync(NAME);
    }
    if (event.type !== 'updated' || event.action.type !== 'success') return;
    clearTimeout(timer);
    timer = setTimeout(() => void Storage.setItem(NAME, pack(client)), SAVE_AFTER);
  });
}
