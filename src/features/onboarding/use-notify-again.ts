import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { isOwn, usePacks } from '@/features/packs/store';
import { useSession } from '@/features/session/store';

const AFTER_PACKS = 3;
const DELAY = 1200;

/** Paket bitiş ekranında kullanılır. Sırası geldiyse true döner; o ekranda başka şey sorulmaz. */
export function useNotifyAgain(active: boolean) {
  const [due] = useState(() => active && useSession.getState().askNotifyLater && usePacks.getState().packs.filter(isOwn).length >= AFTER_PACKS);
  useFocusEffect(
    useCallback(() => {
      if (!due || !useSession.getState().askNotifyLater) return;
      const timer = setTimeout(() => {
        useSession.getState().setAskNotifyLater(false);
        router.push('/notify');
      }, DELAY);
      return () => clearTimeout(timer);
    }, [due]),
  );
  return due;
}
