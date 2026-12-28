import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';

export type Subscription = {
  active: boolean; plan: string | null; isTrial: boolean; willRenew: boolean; billingIssue: boolean; periodEnd: string | null; store: string | null;
};

const KEY = ['me', 'subscription'];
export const useSubscription = () => useQuery({ queryKey: KEY, queryFn: ({ signal }) => api<Subscription>('/me/subscription', { signal }) });
export const cachedSubscription = () => queryClient.getQueryData<Subscription>(KEY);

/** Sunucu durumu RevenueCat'ten yeniden okur; webhook beklenmez. */
export async function syncSubscription() {
  queryClient.setQueryData(KEY, await api<Subscription>('/me/subscription/sync', { method: 'POST' }));
}
