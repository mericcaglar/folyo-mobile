import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { justSawAd } from '@/features/ads/history';
import { useConfig } from '@/shared/api/config';
import { storage } from '@/shared/storage';
import { shouldOfferYearly } from './plans';
import { CAN_BUY, planOf, usePaid } from './store';
import { useSubscription } from './subscription';

/** folyo+ kendiliğinden ömürde bir kez, bu kadarıncı sticker bitince çıkar. */
const INTRO_AT = 3;
const DELAY = 1200;

type Shown = { made: number; intro: boolean; yearlyAt: number | null };
const useShown = create<Shown>()(
  persist((): Shown => ({ made: 0, intro: false, yearlyAt: null }), { name: 'plus-prompts', storage }),
);

export const countSticker = () => useShown.setState(({ made }) => ({ made: made + 1 }));

/** Üçüncü sticker'ın bitiş ekranında folyo+'yı tanıtır. Sırası geldiyse true döner; o ekranda başka şey sorulmaz. */
export function usePlusIntro() {
  const { data } = useSubscription();
  const [due] = useState(() => {
    const { made, intro } = useShown.getState();
    return CAN_BUY && !intro && made >= INTRO_AT;
  });
  const free = data?.active === false;
  useFocusEffect(
    useCallback(() => {
      if (!due || !free || useShown.getState().intro) return;
      const timer = setTimeout(() => {
        useShown.setState({ intro: true });
        router.push('/plus');
      }, DELAY);
      return () => clearTimeout(timer);
    }, [due, free]),
  );
  return due;
}

/** Aylık ve haftalık üyeye, birkaç yenilemeden sonra yıllığı önerir. */
export function useYearlyOffer() {
  const { data } = useSubscription();
  const paid = usePaid((s) => s.paid);
  const snooze = useConfig().data?.limits?.yearlyOfferSnoozeDays ?? 90;
  const plan = data?.active && data.willRenew && !data.billingIssue ? planOf(data.plan) : null;
  useFocusEffect(
    useCallback(() => {
      if (!paid?.active) return;
      const timer = setTimeout(() => {
        if (justSawAd()) return;
        const now = Date.now();
        if (!shouldOfferYearly(plan, paid.firstPaid, paid.lastPaid, now, useShown.getState().yearlyAt, snooze)) return;
        useShown.setState({ yearlyAt: now });
        router.push('/plus/yearly');
      }, DELAY);
      return () => clearTimeout(timer);
    }, [paid, plan, snooze]),
  );
}
