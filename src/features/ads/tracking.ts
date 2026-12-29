import Storage from 'expo-sqlite/kv-store';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Platform } from 'react-native';

import { isOwn, usePacks } from '@/features/packs/store';
import { refreshAdIds } from '@/features/plus/store';
import { useSubscription } from '@/features/plus/subscription';
import { startAds, HAS_ADS } from './start';

const KEY = 'tracking-asked';
const DELAY = 1500;

/** iPhone izin sorusunu bir kez gösterir; cevaplanmışsa ya da daha önce açıklandıysa false. */
export async function shouldAskTracking() {
  if (Platform.OS !== 'ios' || Storage.getItemSync(KEY)) return false;
  const { getTrackingPermissionsAsync } = await import('expo-tracking-transparency');
  return (await getTrackingPermissionsAsync()).status === 'undetermined';
}

/** Soru karşılamanın sonunda çıkar; karşılamayı atlayana (paylaş menüsünden gelene) ilk paketinden sonra sorulur. */
export function useTrackingAsk() {
  const free = useSubscription().data?.active === false;
  const started = usePacks((s) => s.packs.some(isOwn));
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'ios' || !HAS_ADS || !free || !started || Storage.getItemSync(KEY)) return;
      let live = true;
      const timer = setTimeout(async () => {
        try {
          if (!(await startAds())) return;
          if ((await shouldAskTracking()) && live) router.push('/tracking');
        } catch (error) {
          console.warn('İzleme izni sorulamadı', error);
        }
      }, DELAY);
      return () => {
        live = false;
        clearTimeout(timer);
      };
    }, [free, started]),
  );
}

export async function askTracking() {
  const { requestTrackingPermissionsAsync } = await import('expo-tracking-transparency');
  Storage.setItemSync(KEY, '1');
  await requestTrackingPermissionsAsync();
  // İzin verildiyse reklam kimliği ancak şimdi okunabilir.
  refreshAdIds();
}
