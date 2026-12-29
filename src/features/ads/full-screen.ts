import { useEffect, useRef } from 'react';
import type { InterstitialAd } from 'react-native-google-mobile-ads';

import { useIsPlus } from '@/features/plus/use-plus';
import { useSubscription } from '@/features/plus/subscription';
import { useConfig } from '@/shared/api/config';
import { useAdHistory } from './history';
import { AD_DEFAULTS, canShowFullScreen } from './rules';
import { adUnit, reportPaid, startAds } from './start';

/**
 * Paket sohbete eklendikten sonra, kişi bitiş ekranından çıkarken gösterilen tam ekran reklam.
 * `done` olunca sessizce yüklenir; o ana kadar gelmediyse kimse bekletilmez, reklam atlanır.
 */
export function useFullScreenAd(done: boolean) {
  const known = useSubscription().data !== undefined;
  const plus = useIsPlus();
  const config = useConfig().data?.ads ?? AD_DEFAULTS;
  const ready = useRef<InterstitialAd | null>(null);

  useEffect(() => {
    if (!done || !known || plus || !canShowFullScreen(useAdHistory.getState(), Date.now(), config)) return;
    let live = true;
    let ad: InterstitialAd | null = null;
    startAds().then((lib) => {
      const unit = lib && adUnit(lib, 'INTERSTITIAL');
      if (!live || !lib || !unit) return;
      ad = lib.InterstitialAd.createForAdRequest(unit);
      ad.addAdEventListener(lib.AdEventType.LOADED, () => {
        ready.current = ad;
      });
      ad.addAdEventListener(lib.AdEventType.ERROR, () => {
        ready.current = null;
      });
      ad.addAdEventListener(lib.AdEventType.PAID, reportPaid(unit, 'after_send'));
      ad.load();
    });
    return () => {
      live = false;
      // Gösterilen reklam `ready`den çıkmıştır; onu ekran kapanırken yok etmeyiz.
      if (ad && ready.current === ad) ad.destroy();
      ready.current = null;
    };
  }, [done, known, plus, config]);

  return function show() {
    const ad = ready.current;
    if (!ad) return;
    ready.current = null;
    useAdHistory.setState(({ fullScreens }) => ({ fullScreens: [...fullScreens, Date.now()].slice(-10) }));
    ad.show().catch((error) => console.warn('Reklam gösterilemedi', error));
  };
}
