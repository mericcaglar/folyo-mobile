import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { storage } from '@/shared/storage';
import type { AdHistory } from './rules';

export const useAdHistory = create<AdHistory>()(
  persist((): AdHistory => ({ since: Date.now(), packsSent: 0, fullScreens: [], lastRewarded: 0 }), { name: 'ads', storage }),
);
// `since` ilk açılışta diske yazılsın diye.
useAdHistory.setState({});

const QUIET = 10 * 60_000;
/** Reklamın hemen ardından başka bir şey istenmez. */
export function justSawAd(now = Date.now()) {
  const { fullScreens, lastRewarded } = useAdHistory.getState();
  return now - Math.max(lastRewarded, fullScreens.at(-1) ?? 0) < QUIET;
}
