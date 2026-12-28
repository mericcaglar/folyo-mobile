import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';

import { useIsPlus } from '@/features/plus/use-plus';
import { api } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';
import type { CharacterId } from '@/shared/characters';

/** folyo+ içindeki 12 karakter. Kalan 52'si hep bedava. */
const LOCKED: ReadonlySet<CharacterId> = new Set<CharacterId>([
  'zurafa', 'rakun', 'kaplumbaga', 'ananas', 'boba', 'mantar', 'gunes', 'ates', 'kurukafa', 'balkabagi', 'kardanadam', 'beyin',
]);

type Rewards = { charactersUnlockedUntil: string | null; remainingToday: Record<'ai_sticker' | 'character_unlock' | 'watermark', number> };

const REWARDS = ['me', 'rewards'];
export const useRewards = () => useQuery({ queryKey: REWARDS, queryFn: ({ signal }) => api<Rewards>('/me/rewards', { signal }) });

/** Kilitli karakterleri bir gün açar. Reklam gelmeyince sunucu ödülü yine verir. */
export async function unlockCharacters() {
  queryClient.setQueryData(REWARDS, await api<Rewards>('/me/rewards/no-fill', { method: 'POST', body: { kind: 'character_unlock' } }));
}

/** Tek videodaki "folyo ile yapıldı" yazısını kaldırma hakkı. */
export async function grantWatermark() {
  queryClient.setQueryData(REWARDS, await api<Rewards>('/me/rewards/no-fill', { method: 'POST', body: { kind: 'watermark' } }));
}

/** `isLocked` kilit rozetini, `open` dokununca ne olacağını söyler. */
export function useCharacterAccess() {
  const plus = useIsPlus();
  const until = useRewards().data?.charactersUnlockedUntil;
  const isLocked = (id: CharacterId) => LOCKED.has(id) && !plus && !(until && Date.parse(until) > Date.now());
  return {
    isLocked,
    open: (id: CharacterId, then: () => void) => (isLocked(id) ? router.push({ pathname: '/characters/locked', params: { id } }) : then()),
  };
}
