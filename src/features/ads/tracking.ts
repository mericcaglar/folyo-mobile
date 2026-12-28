import Storage from 'expo-sqlite/kv-store';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Platform } from 'react-native';

import { isOwn, usePacks } from '@/features/packs/store';
import { useSubscription } from '@/features/plus/subscription';
import { startAds, HAS_ADS } from './start';

const KEY = 'tracking-asked';
const DELAY = 1500;

/** iPhone'un izin sorusundan önceki açıklama. İlk paketini yapana bir kez, reklam onayından sonra çıkar. */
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
          const { getTrackingPermissionsAsync } = await import('expo-tracking-transparency');
          const { status } = await getTrackingPermissionsAsync();
          if (!live || status !== 'undetermined') return;
          Storage.setItemSync(KEY, '1');
          router.push('/tracking');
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
  await requestTrackingPermissionsAsync();
}
