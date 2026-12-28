import { useQuery } from '@tanstack/react-query';

import { api } from './client';

export type Config = {
  trendingSearches: string[];
  aiIdeas: { tr: string[]; en: string[] };
  /** Alanları `features/ads/rules` açıklar. */
  ads?: {
    feedFirstAfter: number; feedEvery: number; feedMaxPerSession: number; interstitialEnabled: boolean; interstitialPerDay: number;
    interstitialSkipDays: number; interstitialSkipPacks: number; interstitialAfterRewardedMinutes: number;
  };
  /** `adPacksPerDay`: reklam izleyerek günde açılabilecek paket. `freePacks` ve `takenPerPack` alanlarını `features/packs/limits` açıklar. */
  limits?: { yearlyOfferSnoozeDays: number; freePacks?: number; takenPerPack?: number; adPacksPerDay?: number };
  /** Misafire giriş hatırlatma sıklığı. */
  signInPrompt?: { perDay: number; minHoursBetween: number };
};

/** Sunucudan değişen ayarlar; uygulama açıkken bir kez alınır. */
export const useConfig = () =>
  useQuery({ queryKey: ['config'], staleTime: Infinity, queryFn: ({ signal }) => api<Config>('/config', { signal }) });
