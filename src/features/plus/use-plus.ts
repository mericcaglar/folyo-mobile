import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useMe } from '@/features/people/api';
import { connect, HAS_STORE, loadAiPacks, loadPlans, usePaid } from './store';
import { useSubscription } from './subscription';
import { cancelTrialReminder } from './trial-reminder';

export function useIsPlus() {
  const server = useSubscription().data?.active ?? false;
  const paid = usePaid((s) => s.paid?.active ?? false);
  return server || paid;
}

const FRESH = 10 * 60_000;
export function usePlans() {
  const me = useMe();
  const id = me.data?.id;
  const plans = useQuery({ queryKey: ['store', 'plans', id], enabled: Boolean(id), staleTime: FRESH, retry: 1, queryFn: () => loadPlans(id!) });
  // Kişi bilgisi gelmeden mağaza sorulmaz; o da gelmezse ekran sonsuza dek beklemesin.
  return {
    data: plans.data,
    isError: plans.isError || (!id && me.isError),
    isFetching: plans.isFetching || me.isFetching,
    refetch: () => (id ? plans.refetch() : me.refetch()),
  };
}
export function useAiPacks(enabled = true) {
  const id = useMe().data?.id;
  return useQuery({ queryKey: ['store', 'ai', id], enabled: enabled && Boolean(id), staleTime: FRESH, retry: 1, queryFn: () => loadAiPacks(id!) });
}

/** Uygulama açılınca mağazayı bağlar: onay bekleyen alışverişler ve başka telefondaki üyelik böyle görülür. */
export function usePlusSync() {
  const id = useMe().data?.id;
  const { data: subscription } = useSubscription();
  useEffect(() => {
    if (id && HAS_STORE) connect(id).catch((error) => console.warn('Mağaza bağlanamadı', error));
  }, [id]);
  const cancelled = subscription?.active === true && subscription.isTrial && !subscription.willRenew;
  useEffect(() => {
    if (cancelled) cancelTrialReminder().catch(() => {});
  }, [cancelled]);
}
