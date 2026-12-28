import { savings, shouldOfferYearly, trialDays, yearlyCost } from './plans';

type Product = Parameters<typeof trialDays>[0];
const DAY = 86_400_000;

test('iPhone denemesi yalnız hakkı olana yazılır', () => {
  const product = { defaultOption: null, introPrice: { price: 0, periodUnit: 'WEEK', periodNumberOfUnits: 1, cycles: 1 } } as Product;
  expect([trialDays(product, true), trialDays(product, false)]).toEqual([7, 0]);
  const paid = { defaultOption: null, introPrice: { price: 9, periodUnit: 'WEEK', periodNumberOfUnits: 1, cycles: 1 } } as Product;
  expect(trialDays(paid, true)).toBe(0);
});

test('Android denemesi mağazanın verdiği seçenekten okunur', () => {
  expect(trialDays({ introPrice: null, defaultOption: { freePhase: { billingPeriod: { unit: 'DAY', value: 7 } } } } as unknown as Product, false)).toBe(7);
});

test('indirim gerçek fiyatlardan hesaplanır', () => {
  const monthly = { id: 'monthly', amount: 199.99 } as const;
  expect(yearlyCost(monthly)).toBeCloseTo(2399.88);
  expect(savings({ id: 'yearly', amount: 799.99 }, monthly)).toBe(66);
  expect(savings({ id: 'yearly', amount: 3000 }, monthly)).toBe(0);
});

test('yıllık önerisi zamanında ve bir kez çıkar', () => {
  const now = 1000 * DAY;
  expect(shouldOfferYearly('monthly', now - 61 * DAY, now, now, null, 90)).toBe(true);
  expect(shouldOfferYearly('monthly', now - 31 * DAY, now, now, null, 90)).toBe(false);
  expect(shouldOfferYearly('weekly', now - 21 * DAY, now, now, null, 90)).toBe(true);
  expect(shouldOfferYearly('weekly', now - 21 * DAY, now, now, now - 10 * DAY, 90)).toBe(false);
  expect(shouldOfferYearly('yearly', 0, now, now, null, 90)).toBe(false);
});
