import { NativeModules, Platform } from 'react-native';

/**
 * Adjust: kullanıcının hangi reklamdan geldiğini ölçer.
 *
 * Satın almalar buradan GÖNDERİLMEZ. Onları gerçek tutarıyla RevenueCat sunucudan yollar (Adjust'taki `rc_*` olayları);
 * böylece uygulama kapalıyken olan yenilemeler de sayılır ve hiçbir gelir iki kez yazılmaz.
 * Kişisel veri ya da kullanıcı numarası da gönderilmez.
 */
const APP_TOKEN = 'yzvs19hmx4ao';

/** Adjust > AppView > Folyo > Events. "Tek" olanları Adjust telefon başına bir kez sayar. */
const EVENTS = {
  onboarding_done: '4mla1o', // tek
  first_sticker: 'frx8zw', // tek
  first_pack: '1j88h1', // tek
  account_saved: 'xsbl1z', // tek
  pack_sent: 'imsd1l',
  paywall_view: '6ll9st',
  checkout_started: 'iqdax8',
} as const;
export type EventName = keyof typeof EVENTS;

/** Geliştirme ve TestFlight kurulumları gerçek rakamlara karışmaz. */
const SANDBOX = __DEV__ || process.env.EXPO_PUBLIC_TEST_ADS === '1';
/** Karşılamanın sonundaki izin cevabı ilk ölçüme yetişsin diye beklenecek saniye. */
const WAIT_FOR_ANSWER = 180;

type Lib = typeof import('react-native-adjust');
let started: Promise<Lib | null> | null = null;

async function begin(waitForAnswer: boolean): Promise<Lib | null> {
  // Paketi içermeyen eski derlemede yüklemeye kalkmak uygulamayı düşürür.
  if (!NativeModules.Adjust) return null;
  const lib = await import('react-native-adjust');
  const { Adjust, AdjustConfig } = lib;
  const config = new AdjustConfig(APP_TOKEN, SANDBOX ? AdjustConfig.EnvironmentSandbox : AdjustConfig.EnvironmentProduction);
  config.setLogLevel(__DEV__ ? AdjustConfig.LogLevelInfo : AdjustConfig.LogLevelSuppress);
  if (Platform.OS === 'ios' && waitForAnswer) config.setAttConsentWaitingInterval(WAIT_FOR_ANSWER);
  Adjust.initSdk(config);
  return lib;
}

/** Açılışta bir kez. İzin sorusu henüz sorulmadıysa ilk ölçüm cevabı bekler. */
export function startAdjust(waitForAnswer: boolean) {
  started ??= begin(waitForAnswer).catch((error) => {
    console.warn('Adjust başlatılamadı', error);
    return null;
  });
}

/** Ölçüm hiçbir zaman ekranı bekletmez ve hata göstermez. */
export function track(name: EventName, details: Record<string, string> = {}) {
  started
    ?.then((lib) => {
      if (!lib) return;
      const event = new lib.AdjustEvent(EVENTS[name]);
      Object.entries(details).forEach(([key, value]) => event.addCallbackParameter(key, value));
      lib.Adjust.trackEvent(event);
    })
    .catch((error) => console.warn('Olay gönderilemedi', name, error));
}

/** AdMob'un gösterim başına bildirdiği tahmini kazanç. Hangi reklamdan gelen kişinin ne kazandırdığı buradan çıkar. */
export function trackAdRevenue({ value, currency, network, unit, placement }: {
  value: number; currency: string; network?: string; unit: string; placement: string;
}) {
  started
    ?.then((lib) => {
      if (!lib) return;
      const revenue = new lib.AdjustAdRevenue('admob_sdk');
      revenue.setRevenue(value, currency);
      revenue.setAdImpressionsCount(1);
      if (network) revenue.setAdRevenueNetwork(network);
      revenue.setAdRevenueUnit(unit);
      revenue.setAdRevenuePlacement(placement);
      lib.Adjust.trackAdRevenue(revenue);
    })
    .catch((error) => console.warn('Reklam kazancı gönderilemedi', error));
}

/** RevenueCat'in satın almayı doğru kuruluma yazması için gereken numara. İlk ölçüm gidene dek beklenir. */
export async function adjustId(): Promise<string | null> {
  const lib = await started;
  return lib ? new Promise((resolve) => lib.Adjust.getAdid(resolve)) : null;
}
