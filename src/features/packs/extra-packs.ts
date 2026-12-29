import { useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { watchAd } from '@/features/ads/rewarded';
import { HAS_REWARDED } from '@/features/ads/start';
import { useMe } from '@/features/people/api';
import { useConfig } from '@/shared/api/config';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { storage } from '@/shared/storage';
import { toast, toastDone } from '@/shared/ui/toast';

/** Sunucu ayarı gelmezse geçerli olan; 0 olursa reklamla paket açılmaz. */
const PER_DAY = 2;

/** Reklam izleyerek açılan paket yerleri. Paketler telefonda durduğu için bu da burada durur. */
type ExtraPacks = { count: number; earnedAt: number[] };
export const useExtraPacks = create<ExtraPacks>()(persist((): ExtraPacks => ({ count: 0, earnedAt: [] }), { name: 'extra-packs', storage }));

export function leftToday(earnedAt: number[], perDay: number, now: number) {
  const today = new Date(now).toDateString();
  return Math.max(0, perDay - earnedAt.filter((time) => new Date(time).toDateString() === today).length);
}

/** `available`: bugün reklamla paket açılabilir. `earn` yer açıldıysa true döner. */
export function useEarnPack() {
  const t = useStrings();
  const { data: me } = useMe();
  const perDay = useConfig().data?.limits?.adPacksPerDay ?? PER_DAY;
  const [now] = useState(() => Date.now());
  const left = useExtraPacks((s) => leftToday(s.earnedAt, perDay, now));
  const [busy, setBusy] = useState(false);

  async function earn() {
    if (busy) return false;
    setBusy(true);
    try {
      // Reklam gelmediyse kişi bekletilmez, yer yine açılır; günlük sınır onu da sayar.
      if ((await watchAd('extra_pack', me?.id ?? '')) === 'closed') return false;
      useExtraPacks.setState((s) => ({ count: s.count + 1, earnedAt: [...s.earnedAt, Date.now()].slice(-20) }));
      haptic.success();
      toastDone(t.extraPackReady);
      return true;
    } catch (error) {
      console.warn('Ek paket açılamadı', error);
      toast(t.actionFailed);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { available: HAS_REWARDED && left > 0, busy, earn };
}
