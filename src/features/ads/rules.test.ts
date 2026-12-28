import { AD_DEFAULTS, canShowFullScreen, feedRows } from './rules';

const DAY = 86_400_000;
const now = new Date(2026, 5, 20, 12).getTime();
const calm = { since: now - 5 * DAY, packsSent: 4, fullScreens: [], lastRewarded: 0 };

test('tam ekran reklam ilk günlerde, ilk paketlerde ve ödüllüden hemen sonra çıkmaz', () => {
  expect(canShowFullScreen(calm, now, AD_DEFAULTS)).toBe(true);
  expect(canShowFullScreen({ ...calm, since: now - 2 * DAY }, now, AD_DEFAULTS)).toBe(false);
  expect(canShowFullScreen({ ...calm, packsSent: 3 }, now, AD_DEFAULTS)).toBe(false);
  expect(canShowFullScreen({ ...calm, lastRewarded: now - 60_000 }, now, AD_DEFAULTS)).toBe(false);
  expect(canShowFullScreen(calm, now, { ...AD_DEFAULTS, interstitialEnabled: false })).toBe(false);
});

test('tam ekran reklam günde bir kez', () => {
  expect(canShowFullScreen({ ...calm, fullScreens: [now - 3_600_000] }, now, AD_DEFAULTS)).toBe(false);
  expect(canShowFullScreen({ ...calm, fullScreens: [now - DAY] }, now, AD_DEFAULTS)).toBe(true);
});

const items = (n: number) => Array.from({ length: n }, (_, i) => ({ id: String(i) }));
const adsAfter = (n: number) => {
  let seen = 0;
  return feedRows(items(n), AD_DEFAULTS).flatMap((row) => {
    if (row.kind === 'ad') return [seen];
    seen += row.items.length;
    return [];
  });
};

test('akışta reklam 6. paketten sonra, sonra her 6 pakette bir, en çok 4', () => {
  expect(adsAfter(5)).toEqual([]);
  expect(adsAfter(16)).toEqual([6, 12]);
  expect(adsAfter(80)).toEqual([6, 12, 18, 24]);
});

test('her sekmenin reklamı kendinindir', () => {
  const slots = feedRows(items(12), AD_DEFAULTS, 100).flatMap((row) => (row.kind === 'ad' ? [row.slot] : []));
  expect(slots).toEqual([100, 101]);
});

test('üyede reklam satırı yok, tek kalan paket kaybolmaz', () => {
  const rows = feedRows(items(7), null);
  expect(rows.every((row) => row.kind === 'items')).toBe(true);
  expect(rows).toHaveLength(4);
});
