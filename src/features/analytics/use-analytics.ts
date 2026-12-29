import { useEffect } from 'react';

import { usePacks } from '@/features/packs/store';
import { useSession } from '@/features/session/store';
import { startAdjust, track } from './adjust';
import { milestones } from './milestones';

/** Kökte bir kez çalışır. Olayları tek yerden izler; paket ve oturum kodu ölçümü bilmez. */
export function useAnalytics() {
  useEffect(() => {
    startAdjust(!useSession.getState().onboarded);
    const packs = usePacks.subscribe((now, before) => {
      if (now.packs !== before.packs) milestones(before.packs, now.packs).forEach((name) => track(name));
    });
    const session = useSession.subscribe((now, before) => {
      // Silip yeniden kuran da `onboarded` olur ama karşılamayı görmemiştir.
      if (now.onboarded && !before.onboarded && now.guest === before.guest) track('onboarding_done');
    });
    return () => {
      packs();
      session();
    };
  }, []);
}
