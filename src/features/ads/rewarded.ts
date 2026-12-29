import { useAdHistory } from './history';
import { adUnit, reportPaid, startAds } from './start';

/** Ödülü sunucuda yazılanlar. */
export type RewardKind = 'ai_sticker' | 'character_unlock' | 'watermark';
/** Kişi bundan uzun bekletilmez. */
const LOAD_LIMIT = 3000;

/**
 * Ödüllü reklamı gösterir. `missing`: reklam gelmedi, `closed`: yarıda kapatıldı.
 * Ödülü sunucu Google'ın imzalı bildirimiyle yazar (`extra_pack` hariç, o telefonda durur); burası yalnız ne olduğunu söyler.
 */
export async function watchAd(kind: RewardKind | 'extra_pack', userId: string): Promise<'earned' | 'closed' | 'missing'> {
  const lib = await startAds();
  const unit = lib && adUnit(lib, 'REWARDED');
  if (!lib || !unit) return 'missing';
  const ad = lib.RewardedAd.createForAdRequest(unit, { serverSideVerificationOptions: { userId, customData: kind } });
  try {
    return await new Promise((resolve) => {
      let earned = false;
      const timer = setTimeout(() => resolve('missing'), LOAD_LIMIT);
      ad.addAdEventListener(lib.RewardedAdEventType.LOADED, () => {
        clearTimeout(timer);
        ad.show().catch(() => resolve('missing'));
      });
      ad.addAdEventListener(lib.RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      });
      ad.addAdEventListener(lib.AdEventType.CLOSED, () => {
        useAdHistory.setState({ lastRewarded: Date.now() });
        resolve(earned ? 'earned' : 'closed');
      });
      ad.addAdEventListener(lib.AdEventType.ERROR, () => {
        clearTimeout(timer);
        resolve('missing');
      });
      ad.addAdEventListener(lib.AdEventType.PAID, reportPaid(unit, kind));
      ad.load();
    });
  } finally {
    ad.removeAllListeners();
    ad.destroy();
  }
}
