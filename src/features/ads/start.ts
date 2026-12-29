import { Platform, TurboModuleRegistry } from 'react-native';
import type { PaidEvent } from 'react-native-google-mobile-ads';

import { trackAdRevenue } from '@/features/analytics/adjust';

export type AdLib = typeof import('react-native-google-mobile-ads');
type Format = 'NATIVE' | 'REWARDED' | 'INTERSTITIAL';

const UNITS: Record<Format, string | undefined> = Platform.OS === 'ios'
  ? { NATIVE: process.env.EXPO_PUBLIC_ADMOB_IOS_NATIVE, REWARDED: process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED, INTERSTITIAL: process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL }
  : { NATIVE: process.env.EXPO_PUBLIC_ADMOB_ANDROID_NATIVE, REWARDED: process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED, INTERSTITIAL: process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL };

/** TestFlight gibi deneme sürümleri: kendi gerçek reklamına basmak AdMob hesabını kapattırabilir. */
const TEST_ADS = __DEV__ || process.env.EXPO_PUBLIC_TEST_ADS === '1';

/** Geliştirirken ve deneme sürümünde Google'ın deneme reklamı gösterilir; yayında kimliği girilmemiş reklam hiç istenmez. */
export const adUnit = (lib: AdLib, format: Format) => (TEST_ADS ? lib.TestIds[format] : UNITS[format]);
export const HAS_ADS = TEST_ADS || Object.values(UNITS).some(Boolean);
export const HAS_REWARDED = TEST_ADS || Boolean(UNITS.REWARDED);

/** Reklamın `PAID` olayına bağlanır; kazancı Adjust'a yazar. */
export const reportPaid = (unit: string, placement: string) => ({ value, currency, responseInfo }: PaidEvent) =>
  trackAdRevenue({ value, currency, unit, placement, network: responseInfo?.loadedAdapterResponse?.adSourceName || undefined });

let started: Promise<AdLib | null> | null = null;

/** Önce onay formu, sonra SDK. Üyede hiç çağrılmaz. Reklam istenemiyorsa null döner. */
export function startAds(): Promise<AdLib | null> {
  started ??= begin().catch((error) => {
    console.warn('Reklam başlatılamadı', error);
    // Ağ geldiğinde yeniden denensin.
    started = null;
    return null;
  });
  return started;
}

async function begin() {
  // Paketi içermeyen eski derlemede yüklemeye kalkmak uygulamayı hata ekranına düşürür.
  if (!HAS_ADS || !TurboModuleRegistry.get('RNGoogleMobileAdsModule')) return null;
  const lib = await import('react-native-google-mobile-ads');
  // Form alınamasa da önceki onay geçerli olabilir; kararı `canRequestAds` verir.
  await lib.AdsConsent.gatherConsent().catch((error) => console.warn('Reklam onayı alınamadı', error));
  if (!(await lib.AdsConsent.getConsentInfo()).canRequestAds) {
    started = null;
    return null;
  }
  const ads = lib.default();
  // Folyo 13+; reklamlar da genel izleyiciye uygun olsun.
  await ads.setRequestConfiguration({ maxAdContentRating: lib.MaxAdContentRating.PG });
  await ads.initialize();
  ads.setAppMuted(true);
  return lib;
}
