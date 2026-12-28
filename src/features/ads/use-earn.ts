import { useState } from 'react';

import { useMe } from '@/features/people/api';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { toast } from '@/shared/ui/toast';
import type { RewardKind } from './rewarded';
import { earn } from './rewards';

/** Ödül geldiyse true. Gelmediyse nedenini kendisi söyler. */
export function useEarn(kind: RewardKind) {
  const t = useStrings();
  const { data: me } = useMe();
  const [busy, setBusy] = useState(false);

  async function start() {
    if (busy || !me) return false;
    setBusy(true);
    try {
      const outcome = await earn(kind, me.id);
      if (outcome === 'given') {
        haptic.success();
        return true;
      }
      // Kendi kapattıysa söylenecek bir şey yok.
      if (outcome !== 'closed') toast({ limit: t.unlockLimit, missing: t.noAdNow, late: t.rewardLate }[outcome]);
    } catch (error) {
      console.warn('Ödül alınamadı', error);
      toast(t.actionFailed);
    } finally {
      setBusy(false);
    }
    return false;
  }
  return { busy, start };
}
