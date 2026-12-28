import { useQuery } from '@tanstack/react-query';

import { usePacks } from '@/features/packs/store';
import { api } from '@/shared/api/client';
import { errorCode } from '@/shared/api/errors';
import { queryClient } from '@/shared/api/query';
import { stickerFile } from '@/shared/files';

export const CATEGORIES = ['komik', 'ofis', 'ask', 'aile', 'hayvan'] as const;
export type Category = (typeof CATEGORIES)[number];
export type RejectReason = 'music_copyright' | 'nudity_violence' | 'insult' | 'stolen_art' | 'personal_photo' | 'spam' | 'other';
export type OwnPack = {
  id: string; title: string; status: 'draft' | 'in_review' | 'published' | 'rejected' | 'unpublished' | 'hidden';
  takeCount: number; likeCount: number; canAppeal: boolean;
  stickers: { id: string; status: 'pending' | 'approved' | 'rejected'; rejectReason: RejectReason | null }[];
};

const key = (id: string) => ['my-pack', id] as const;
const save = (pack: OwnPack) => {
  queryClient.setQueryData(key(pack.id), pack);
  return pack;
};

export const useOwnPack = (id: string | undefined) =>
  useQuery({
    queryKey: key(id ?? ''),
    enabled: Boolean(id),
    queryFn: ({ signal }) => api<OwnPack>(`/me/packs/${id}`, { signal }),
    // İnceleme çoğu zaman saniyeler sürer; ekran açıkken sonucu beklenir.
    refetchInterval: (query) => (query.state.data?.status === 'in_review' ? 5000 : false),
  });

/**
 * Telefondaki paketi sunucudakine eşitler ve incelemeye yollar.
 * Yarıda kesilirse nerede kaldığı pakette yazar; yeniden basınca oradan sürer.
 */
export async function publish(packId: string, category: Category) {
  const read = () => usePacks.getState().packs.find((p) => p.id === packId)!;
  const update = usePacks.getState().updatePack;
  const pack = read();
  const details = { title: pack.name, category, color: pack.color };

  let remote: OwnPack | null = null;
  if (pack.published) {
    try {
      remote = await api<OwnPack>(`/me/packs/${pack.published.id}`, { method: 'PATCH', body: details });
    } catch (error) {
      // Sunucudan silinmişse baştan kurulur.
      if (errorCode(error) !== 'pack_not_found') throw error;
    }
  }
  if (!remote) {
    remote = await api<OwnPack>('/me/packs', { method: 'POST', body: details });
    update(packId, { published: { id: remote.id, category, stickers: {} } });
  }

  const id = remote.id;
  const known = { ...read().published!.stickers };
  const there = new Set(remote.stickers.map((s) => s.id));
  for (const sticker of read().stickers) {
    if (there.has(known[sticker.id])) continue;
    const form = new FormData();
    form.append('image', stickerFile(sticker.file) as unknown as Blob, sticker.file);
    if (sticker.sound) form.append('audio', stickerFile(sticker.sound) as unknown as Blob, sticker.sound);
    form.append('emojis', sticker.emojis.join(','));
    form.append('aiGenerated', String(Boolean(sticker.ai)));
    remote = await api<OwnPack>(`/me/packs/${id}/stickers`, { method: 'POST', body: form });
    known[sticker.id] = remote.stickers[remote.stickers.length - 1].id;
    update(packId, { published: { id, category, stickers: { ...known } } });
  }
  // Yenileri eklendikten sonra çıkarılır; yayındaki paket en az 3 sticker ister.
  const kept = new Set(read().stickers.map((s) => known[s.id]));
  for (const { id: stickerId } of remote.stickers.filter((s) => !kept.has(s.id))) {
    remote = await api<OwnPack>(`/me/packs/${id}/stickers/${stickerId}`, { method: 'DELETE' });
  }
  if (remote.status !== 'published' && remote.status !== 'in_review') {
    remote = await api<OwnPack>(`/me/packs/${id}/submit`, { method: 'POST', body: { rightsConfirmed: true } });
  }
  return save(remote);
}

const act = (action: 'unpublish' | 'appeal' | 'publish-silent') => async (id: string) => {
  const pack = save(await api<OwnPack>(`/me/packs/${id}/${action}`, { method: 'POST' }));
  await queryClient.invalidateQueries({ queryKey: ['feed'] });
  return pack;
};
export const unpublish = act('unpublish');
export const appeal = act('appeal');
export const publishSilent = act('publish-silent');

/** Uygun bulunmayanlar hariç ne kalıyor? */
export function verdict(pack: OwnPack) {
  const rejected = pack.stickers.filter((s) => s.status === 'rejected');
  const reasons = [...new Set(rejected.map((s) => s.rejectReason ?? 'other'))];
  return { reasons, fine: pack.stickers.length - rejected.length, onlyMusic: reasons.length > 0 && reasons.every((r) => r === 'music_copyright') };
}

/** Uygun olmayanları hem telefondan bağımsız olarak sunucudan çıkarır hem yeniden yollar. */
export async function publishWithoutRejected(remote: OwnPack) {
  for (const sticker of remote.stickers.filter((s) => s.status === 'rejected')) {
    await api(`/me/packs/${remote.id}/stickers/${sticker.id}`, { method: 'DELETE' });
  }
  return save(await api<OwnPack>(`/me/packs/${remote.id}/submit`, { method: 'POST', body: { rightsConfirmed: true } }));
}
