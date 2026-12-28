import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { justSawAd } from '@/features/ads/history';
import { useMe } from '@/features/people/api';
import { useConfig } from '@/shared/api/config';
import { storage } from '@/shared/storage';
import { CAN_SIGN_IN } from './availability';
import { canPrompt, DEFAULT_LIMITS } from './prompt-limits';

const useShown = create<{ times: number[] }>()(persist(() => ({ times: [] as number[] }), { name: 'sign-in-prompt', storage }));

/** Ekranın kendi hareketi bitsin, kişi ne olduğunu görsün. */
const DELAY = 1200;

/**
 * Misafire Apple ile girişi hatırlatır. Yalnız bir işin bittiği ekranda kullanılır:
 * sticker yaparken, reklamdan ya da ödemeden hemen sonra çağrılmaz.
 */
export function useSignInPrompt(active = true) {
  const { data: me } = useMe();
  const { data: config } = useConfig();
  const guest = me?.isGuest === true;
  const { perDay, minHoursBetween } = config?.signInPrompt ?? DEFAULT_LIMITS;
  useFocusEffect(
    useCallback(() => {
      if (!active || !CAN_SIGN_IN || !guest) return;
      const timer = setTimeout(() => {
        const { times } = useShown.getState();
        const now = Date.now();
        if (justSawAd(now) || !canPrompt(times, now, { perDay, minHoursBetween })) return;
        useShown.setState({ times: [...times, now].slice(-20) });
        router.push('/sign-in');
      }, DELAY);
      return () => clearTimeout(timer);
    }, [active, guest, perDay, minHoursBetween]),
  );
}
