import type { PackCard } from './api';

type Listed = Pick<PackCard, 'id' | 'publishedAt'>;

/** Son yenilemeden (`since`) sonra yayınlanan paketler. Yalnız sırası değişip listeye giren eski paket sayılmaz. */
export function countNew(before: Listed[], after: Listed[], since: number) {
  const seen = new Set(before.map((pack) => pack.id));
  return new Set(after.filter((pack) => !seen.has(pack.id) && pack.publishedAt && Date.parse(pack.publishedAt) > since).map((pack) => pack.id)).size;
}
