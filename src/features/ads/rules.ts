export type AdConfig = {
  feedFirstAfter: number; feedEvery: number; feedMaxPerSession: number;
  interstitialEnabled: boolean; interstitialPerDay: number; interstitialSkipDays: number; interstitialSkipPacks: number; interstitialAfterRewardedMinutes: number;
};
/** Sunucu ayarı gelmezse geçerli olanlar; sunucudaki `CONFIG_DEFAULTS.ads` ile aynıdır. */
export const AD_DEFAULTS: AdConfig = {
  feedFirstAfter: 6, feedEvery: 6, feedMaxPerSession: 4,
  interstitialEnabled: true, interstitialPerDay: 1, interstitialSkipDays: 3, interstitialSkipPacks: 3, interstitialAfterRewardedMinutes: 10,
};

const DAY = 86_400_000;
export type AdHistory = { since: number; packsSent: number; fullScreens: number[]; lastRewarded: number };

/** Tam ekran reklam: ilk günlerde ve ilk paketlerde, bir de ödüllü reklamın hemen ardından çıkmaz. */
export function canShowFullScreen({ since, packsSent, fullScreens, lastRewarded }: AdHistory, now: number, config: AdConfig) {
  if (!config.interstitialEnabled || now - since < config.interstitialSkipDays * DAY || packsSent <= config.interstitialSkipPacks) return false;
  if (now - lastRewarded < config.interstitialAfterRewardedMinutes * 60_000) return false;
  const today = new Date(now).toDateString();
  return fullScreens.filter((time) => new Date(time).toDateString() === today).length < config.interstitialPerDay;
}

export type FeedRow<T> = { kind: 'items'; key: string; items: T[] } | { kind: 'ad'; key: string; slot: number };

/** İki sütunlu akış; reklam ancak bir satır bitince araya girer. `firstSlot` sekmelerin reklamını ayırır. */
export function feedRows<T extends { id: string }>(items: T[], ads: Pick<AdConfig, 'feedFirstAfter' | 'feedEvery' | 'feedMaxPerSession'> | null, firstSlot = 0): FeedRow<T>[] {
  const rows: FeedRow<T>[] = [];
  let shown = 0;
  let next = ads ? ads.feedFirstAfter : Infinity;
  for (let i = 0; i < items.length; i += 2) {
    const pair = items.slice(i, i + 2);
    rows.push({ kind: 'items', key: pair[0].id, items: pair });
    if (!ads || i + pair.length < next || shown >= ads.feedMaxPerSession) continue;
    const slot = firstSlot + shown++;
    rows.push({ kind: 'ad', key: `ad-${slot}`, slot });
    next += Math.max(2, ads.feedEvery);
  }
  return rows;
}
