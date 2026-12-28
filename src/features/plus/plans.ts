import type { PurchasesPackage, PurchasesStoreProduct } from 'react-native-purchases';

export const PLAN_IDS = ['yearly', 'monthly', 'weekly'] as const;
export type PlanId = (typeof PLAN_IDS)[number];
export type Plan = {
  id: PlanId;
  /** Mağazanın verdiği, para birimiyle yazılmış fiyat. */
  price: string;
  amount: number;
  currency: string;
  perMonth: string | null;
  /** 0 ise bu kişiye deneme yok. */
  trialDays: number;
  pkg: PurchasesPackage;
};

/** Dönem başına AI paketi; sunucudaki `allowanceOf` ile aynıdır. */
export const aiPacksOf = (plan: PlanId, trial: boolean) => (trial || plan === 'weekly' ? 2 : 10);

const DAYS: Record<string, number> = { DAY: 1, WEEK: 7, MONTH: 30, YEAR: 365 };

/**
 * iPhone'da ürünün denemesi herkese görünür, hak ayrıca sorulur (`eligible`).
 * Android yalnız kişinin alabileceği denemeyi verir.
 */
export function trialDays(product: Pick<PurchasesStoreProduct, 'introPrice' | 'defaultOption'>, eligible: boolean) {
  const free = product.defaultOption?.freePhase?.billingPeriod;
  if (free) return (DAYS[free.unit] ?? 0) * free.value;
  const intro = product.introPrice;
  return eligible && intro?.price === 0 ? (DAYS[intro.periodUnit] ?? 0) * intro.periodNumberOfUnits * Math.max(1, intro.cycles) : 0;
}

const PER_YEAR: Record<PlanId, number> = { yearly: 1, monthly: 12, weekly: 52 };
export const yearlyCost = ({ id, amount }: Pick<Plan, 'id' | 'amount'>) => amount * PER_YEAR[id];

/** Yıllık planın, öbür planla geçen bir yıla göre yüzde kaç ucuz olduğu. */
export function savings(yearly: Pick<Plan, 'id' | 'amount'>, other: Pick<Plan, 'id' | 'amount'>) {
  const full = yearlyCost(other);
  return full > 0 ? Math.max(0, Math.floor((1 - yearlyCost(yearly) / full) * 100)) : 0;
}

const DAY = 86_400_000;
/** Yıllığa geçiş önerisi: aylıkta 2., haftalıkta 3. yenilemeden sonra; kapatılınca `snoozeDays` susar. */
export function shouldOfferYearly(plan: PlanId | null, firstPaid: number, lastPaid: number, now: number, askedAt: number | null, snoozeDays: number) {
  if (plan !== 'monthly' && plan !== 'weekly') return false;
  if (askedAt !== null && now - askedAt < snoozeDays * DAY) return false;
  const renewals = Math.round((lastPaid - firstPaid) / DAY / (plan === 'weekly' ? 7 : 30.4));
  return renewals >= (plan === 'weekly' ? 3 : 2);
}
