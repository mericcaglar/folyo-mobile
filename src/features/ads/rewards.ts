import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { ApiError } from '@/shared/api/errors';
import { queryClient } from '@/shared/api/query';
import { type RewardKind, watchAd } from './rewarded';

type Rewards = { charactersUnlockedUntil: string | null; remainingToday: Record<RewardKind, number> };

const KEY = ['me', 'rewards'];
export const useRewards = () => useQuery({ queryKey: KEY, queryFn: ({ signal }) => api<Rewards>('/me/rewards', { signal }) });

const TRIES = 6;
const WAIT = 1000;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function read() {
  const rewards = await api<Rewards>('/me/rewards');
  queryClient.setQueryData(KEY, rewards);
  return rewards;
}

export type Outcome = 'given' | 'closed' | 'limit' | 'missing' | 'late';

/**
 * Reklam izletir ve ödülün hesaba yazılmasını bekler. Reklam gelmediyse ya da Google'ın bildirimi geciktiyse
 * ödül sunucudan yine istenir; AI çizimi para yazdığı için onda bu yol yoktur.
 */
export async function earn(kind: RewardKind, userId: string): Promise<Outcome> {
  const before = (await read()).remainingToday[kind];
  if (before <= 0) return 'limit';
  const seen = await watchAd(kind, userId);
  if (seen === 'closed') return 'closed';
  if (seen === 'earned') {
    for (let i = 0; i < TRIES; i++) {
      await pause(WAIT);
      if ((await read()).remainingToday[kind] < before) return 'given';
    }
  }
  if (kind === 'ai_sticker') return seen === 'earned' ? 'late' : 'missing';
  try {
    queryClient.setQueryData(KEY, await api<Rewards>('/me/rewards/no-fill', { method: 'POST', body: { kind } }));
    return 'given';
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) return 'limit';
    throw error;
  }
}
