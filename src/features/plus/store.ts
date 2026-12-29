import { Platform } from 'react-native';
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import { create } from 'zustand';

import { adjustId, track } from '@/features/analytics/adjust';
import { queryClient } from '@/shared/api/query';
import { PLAN_IDS, type Plan, type PlanId, trialDays } from './plans';
import { cachedSubscription, syncSubscription } from './subscription';

const KEY = Platform.select({ ios: process.env.EXPO_PUBLIC_RC_IOS_KEY, android: process.env.EXPO_PUBLIC_RC_ANDROID_KEY }) ?? '';
export const HAS_STORE = KEY !== '';
/** Mağaza anahtarı olmayan yayında folyo+ düğmeleri görünmez; geliştirirken ekranlar gezilebilir. */
export const CAN_BUY = HAS_STORE || __DEV__;

const ENTITLEMENT = 'folyo_plus';
const PACKAGES = { yearly: 'annual', monthly: 'monthly', weekly: 'weekly' } as const;
/** RevenueCat'teki 5'li AI paketi teklifi. */
const AI_OFFERING = 'ai_packs';

type Paid = { active: boolean; firstPaid: number; lastPaid: number; products: string[]; manageUrl: string | null };
/** Mağazanın telefondaki cevabı; sunucu geciktiğinde ödeyen kişi beklemesin diye tutulur. */
export const usePaid = create<{ paid: Paid | null }>(() => ({ paid: null }));

function remember(info: CustomerInfo) {
  const plus = info.entitlements.active[ENTITLEMENT];
  usePaid.setState({
    paid: {
      active: Boolean(plus), firstPaid: plus?.originalPurchaseDateMillis ?? 0, lastPaid: plus?.latestPurchaseDateMillis ?? 0,
      products: info.activeSubscriptions, manageUrl: info.managementURL,
    },
  });
  const known = cachedSubscription();
  if (known && known.active !== Boolean(plus)) syncSubscription().catch((error) => console.warn('Üyelik eşitlenemedi', error));
}

let user: string | null = null;
let line: Promise<unknown> = Promise.resolve();

/** Mağazayı bizim kullanıcı numaramızla açar. Çağrılar sıraya girer; kimlik iki kez kurulmaz. */
export function connect(userId: string) {
  const run = async () => {
    if (!HAS_STORE) throw new Error('RevenueCat anahtarı yok');
    const { default: Purchases } = await import('react-native-purchases');
    if (user === userId) return Purchases;
    if (await Purchases.isConfigured()) {
      usePaid.setState({ paid: null });
      remember((await Purchases.logIn(userId)).customerInfo);
    } else {
      Purchases.configure({ apiKey: KEY, appUserID: userId });
      Purchases.addCustomerInfoUpdateListener(remember);
    }
    user = userId;
    refreshAdIds();
    return Purchases;
  };
  const next = line.then(run, run);
  line = next.catch(() => {});
  return next;
}

/**
 * RevenueCat satın almaları Adjust'a bu numaralarla yazar. Bağlanınca ve izin cevabından sonra çağrılır;
 * izin verilmediyse iPhone reklam kimliğini zaten vermez.
 */
export function refreshAdIds() {
  if (!user) return;
  const work = async () => {
    const { default: Purchases } = await import('react-native-purchases');
    await Purchases.collectDeviceIdentifiers();
    const id = await adjustId();
    if (id) await Purchases.setAdjustID(id);
  };
  work().catch((error) => console.warn('Ölçüm numarası mağazaya verilemedi', error));
}

export async function loadPlans(userId: string): Promise<Plan[]> {
  const Purchases = await connect(userId);
  const { current } = await Purchases.getOfferings();
  const found = PLAN_IDS.flatMap((id) => {
    const pkg = current?.[PACKAGES[id]];
    return pkg ? [{ id, pkg }] : [];
  });
  if (!found.length) throw new Error('Mağazada plan yok');
  const eligible = Platform.OS === 'ios' ? await Purchases.checkTrialOrIntroductoryPriceEligibility(found.map(({ pkg }) => pkg.product.identifier)) : {};
  return found.map(({ id, pkg }) => {
    const { product } = pkg;
    return {
      id, pkg, price: product.priceString, amount: product.price, currency: product.currencyCode, perMonth: product.pricePerMonthString,
      // 2: hakkı var. Bilinmiyorsa deneme sözü verilmez.
      trialDays: trialDays(product, eligible[product.identifier]?.status === 2),
    };
  });
}

export async function loadAiPacks(userId: string): Promise<PurchasesPackage> {
  const Purchases = await connect(userId);
  const pkg = (await Purchases.getOfferings()).all[AI_OFFERING]?.availablePackages[0];
  if (!pkg) throw new Error('Mağazada AI paketi yok');
  return pkg;
}

/** Vazgeçilirse false. Android'de plan değişikliği şimdiki dönem bitince başlar. */
export async function buy(userId: string, pkg: PurchasesPackage, change = false): Promise<boolean> {
  const Purchases = await connect(userId);
  const { PURCHASES_ERROR_CODE, STORE_REPLACEMENT_MODE } = await import('react-native-purchases');
  const old = change && Platform.OS === 'android' ? usePaid.getState().paid?.products[0]?.split(':')[0] : undefined;
  track('checkout_started', { product: pkg.product.identifier });
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg, null, old ? { oldProductIdentifier: old, replacementMode: STORE_REPLACEMENT_MODE.DEFERRED } : null);
    remember(customerInfo);
  } catch (error) {
    if ((error as { code?: string }).code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return false;
    throw error;
  }
  await afterPurchase();
  return true;
}

/** Ödeme alındı; sunucu cevap vermese de kişiye hata gösterilmez, webhook tamamlar. */
async function afterPurchase() {
  await syncSubscription().catch((error) => console.warn('Üyelik eşitlenemedi', error));
  queryClient.invalidateQueries({ queryKey: ['ai', 'quota'] });
}

/** Geri gelen üyelik yoksa false. */
export async function restore(userId: string) {
  const Purchases = await connect(userId);
  const info = await Purchases.restorePurchases();
  remember(info);
  await afterPurchase();
  return Boolean(info.entitlements.active[ENTITLEMENT]);
}

export const planOf = (plan: string | null | undefined): PlanId | null => PLAN_IDS.find((id) => id === plan) ?? null;
