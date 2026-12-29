import { useQuery } from '@tanstack/react-query';

import { type PackCard, type PackDetail, usePages } from '@/features/discover/api';
import { api } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';

export type Me = {
  id: string; isGuest: boolean; username: string | null; bio: string | null; avatarUrl: string | null;
  interests: string[]; aiPhotoConsent: boolean; takeCount: number; followerCount: number; followingCount: number;
  /** Kaçıncı üye olduğu; sunucu göndermezse kartta yazmaz. */
  memberNumber?: number;
};
export type Profile = Omit<Me, 'isGuest' | 'interests' | 'aiPhotoConsent' | 'username'> & {
  username: string; packCount: number; following: boolean; isMe: boolean;
};
export type Blocked = { id: string; username: string | null; avatarUrl: string | null };
export type Notification = {
  id: string; type: string; title: string; body: string; packId: string | null; packColor: string | null;
  /** AI bildirimlerinde çizimin kimliği; sunucu göndermezse AI ekranı açılır. */
  jobId?: string | null;
  actor: { username: string; avatarUrl: string | null } | null; read: boolean; createdAt: string;
};

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: ({ signal }) => api<Me>('/me', { signal }) });

export async function updateMe(next: { username?: string; bio?: string | null; locale?: string; interests?: string[] }) {
  const me = await api<Me>('/me', { method: 'PATCH', body: next });
  queryClient.setQueryData(['me'], me);
  return me;
}

export const useProfile = (username: string) =>
  useQuery({ queryKey: ['person', username], queryFn: ({ signal }) => api<Profile>(`/users/${encodeURIComponent(username)}`, { signal }) });

export const useProfilePacks = (username: string, enabled = true) =>
  usePages<PackCard>(['person', username, 'packs'], `/users/${encodeURIComponent(username)}/packs`, {}, enabled);

export async function follow(username: string, on: boolean) {
  const { following } = await api<{ following: boolean }>(`/users/${encodeURIComponent(username)}/follow`, { method: on ? 'POST' : 'DELETE' });
  queryClient.setQueriesData<PackDetail>({ queryKey: ['pack'] }, (old) => old && (old.owner.username === username ? { ...old, following } : old));
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['person', username], exact: true }),
    queryClient.invalidateQueries({ queryKey: ['feed', 'following'] }),
    queryClient.invalidateQueries({ queryKey: ['me'] }),
  ]);
}

export const useBlocked = () => useQuery({ queryKey: ['blocks'], queryFn: ({ signal }) => api<Blocked[]>('/me/blocks', { signal }) });

export async function setBlocked(userId: string, on: boolean) {
  await api(`/me/blocks/${userId}`, { method: on ? 'POST' : 'DELETE' });
  // Engel akışı, aramayı, profili ve takipleri birlikte değiştirir.
  await queryClient.invalidateQueries();
}

export const useNotifications = () => usePages<Notification>(['notifications', 'list'], '/me/notifications');
export const useUnreadCount = () =>
  useQuery({ queryKey: ['notifications', 'unread'], queryFn: ({ signal }) => api<{ count: number }>('/me/notifications/unread-count', { signal }) });

export async function markNotificationsRead() {
  await api('/me/notifications/read', { method: 'POST' });
  queryClient.setQueryData(['notifications', 'unread'], { count: 0 });
}
