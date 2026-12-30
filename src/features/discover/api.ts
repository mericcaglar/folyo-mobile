import { type InfiniteData, queryOptions, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';

import { api } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';

export type Mood = 'iyiyim' | 'koptum' | 'sinirliyim' | 'asik' | 'uykum_var' | 'bittim' | 'havali';
export type Owner = { id: string; username: string | null; avatarUrl: string | null };
export type PackCard = {
  id: string; title: string; color: string | null; aiGenerated: boolean; hasAudio: boolean;
  /** Paketsiz paylaşılan tek sticker. */
  single: boolean;
  stickerCount: number; takeCount: number; likeCount: number; owner: Owner;
  covers: { id: string; url: string; animated: boolean }[];
  publishedAt?: string | null;
};
export type RemoteSticker = {
  id: string; label: string | null; emojis: string[]; animated: boolean; url: string; thumbUrl: string; audioUrl: string | null;
};
export type PackDetail = PackCard & {
  liked: boolean; taken: boolean; following: boolean; shareUrl: string; stickers: RemoteSticker[]; similar: PackCard[];
};
export type SingleSticker = RemoteSticker & {
  takeCount: number; pack: { id: string; title: string; username: string | null };
  /** Paketsiz paylaşılmış; `pack` yalnız taşıyıcısıdır. */
  single: boolean; owner: { id: string; username: string | null };
};
export type Person = { id: string; username: string; avatarUrl: string | null; takeCount: number };
export type Page<T> = { items: T[]; nextCursor: string | null };
type Target = 'whatsapp' | 'telegram' | 'imessage' | 'other';

const query = (params: Record<string, string | null | undefined>) => {
  const filled = Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]));
  return filled.length ? `?${filled.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&')}` : '';
};

export function usePages<T>(key: readonly unknown[], path: string, params: Record<string, string | undefined> = {}, enabled = true) {
  return useInfiniteQuery({
    queryKey: key,
    enabled,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => api<Page<T>>(path + query({ ...params, cursor: pageParam }), { signal }),
    getNextPageParam: (last) => last.nextCursor,
  });
}

export const usePackFeed = (mood: Mood | null, enabled: boolean) =>
  usePages<PackCard>(['feed', 'packs', mood], '/feed/packs', { mood: mood ?? undefined }, enabled);
export const useStickerFeed = (mood: Mood | null, enabled: boolean) =>
  usePages<SingleSticker>(['feed', 'stickers', mood], '/feed/stickers', { mood: mood ?? undefined }, enabled);
export const useSinglesOf = (username: string, enabled = true) =>
  usePages<SingleSticker>(['singles', username], `/users/${encodeURIComponent(username)}/stickers`, {}, enabled);
export const useFollowingFeed = (enabled: boolean) => usePages<PackCard>(['feed', 'following'], '/feed/following', {}, enabled);

/** Keşfet'in listelerinde şu an duran paketler. */
export const feedPacks = () =>
  [['feed', 'packs', null], ['feed', 'following']]
    .flatMap((key) => queryClient.getQueryData<InfiniteData<Page<PackCard>>>(key)?.pages ?? [])
    .flatMap((page) => page.items);

export const useDailyPack = () =>
  useQuery({ queryKey: ['feed', 'daily'], queryFn: ({ signal }) => api<{ pack: PackCard | null }>('/feed/daily', { signal }) });

const packQuery = (id: string) => queryOptions({ queryKey: ['pack', id], queryFn: ({ signal }) => api<PackDetail>(`/packs/${id}`, { signal }) });
export const usePublicPack = (id: string, enabled = true) => useQuery({ ...packQuery(id), enabled });

/** Paketi ve ilk küçük resimlerini önceden indirir. Olmazsa sırası gelince yine denenir. */
export async function preparePack(id: string, count: number) {
  await queryClient.prefetchQuery(packQuery(id));
  const thumbs = queryClient.getQueryData(packQuery(id).queryKey)?.stickers.slice(0, count).map((sticker) => sticker.thumbUrl);
  if (thumbs?.length) await Image.prefetch(thumbs, 'memory-disk').catch(() => false);
}

export const useSearch = (q: string) =>
  useQuery({
    queryKey: ['search', q],
    enabled: q.length > 0,
    queryFn: ({ signal }) => api<{ packs: PackCard[]; users: Person[] }>(`/search${query({ q })}`, { signal }),
    placeholderData: (previous) => previous,
  });

export async function likePack(id: string, on: boolean) {
  const patch = (next: Partial<PackDetail>) =>
    queryClient.setQueryData<PackDetail>(['pack', id], (old) => old && { ...old, ...next });
  patch({ liked: on });
  try {
    patch(await api<{ liked: boolean; likeCount: number }>(`/packs/${id}/like`, { method: on ? 'POST' : 'DELETE' }));
  } catch (error) {
    patch({ liked: !on });
    throw error;
  }
}

/** Alma sayısı sahibinin gördüğü sayıdır; başarısız olursa kişiyi bekletmeye değmez. */
export function recordTake(packId: string, target: Target) {
  api(`/packs/${packId}/take`, { method: 'POST', body: { target } })
    .then(() => queryClient.invalidateQueries({ queryKey: ['pack', packId] }))
    .catch((error) => console.warn('Alma sayılamadı', error));
}

/** Tek sticker alındı; aynısı yeniden alınırsa sunucu saymaz. */
export function recordStickerTake(stickerId: string) {
  api(`/stickers/${stickerId}/take`, { method: 'POST' }).catch((error) => console.warn('Alma sayılamadı', error));
}

/** Listede görünen sticker; tek tek bakarken paketin tamamını beklemeye gerek kalmaz. */
export function knownSticker(id: string): SingleSticker | undefined {
  const lists = [{ queryKey: ['feed', 'stickers'] }, { queryKey: ['singles'] }]
    .flatMap((filter) => queryClient.getQueriesData<InfiniteData<Page<SingleSticker>>>(filter));
  return lists.flatMap(([, data]) => data?.pages ?? []).flatMap((page) => page.items).find((s) => s.id === id);
}

export type ReportReason = 'insult' | 'nudity_violence' | 'my_photo_or_video' | 'stolen_art' | 'spam';
export async function report(input: { targetType: 'pack' | 'user' | 'ai'; targetId: string; reason: ReportReason; blockOwner: boolean }) {
  await api('/reports', { method: 'POST', body: input });
  // Şikâyet edilen paket artık hiçbir listede çıkmamalı.
  await Promise.all([queryClient.invalidateQueries({ queryKey: ['feed'] }), queryClient.invalidateQueries({ queryKey: ['singles'] })]);
}
