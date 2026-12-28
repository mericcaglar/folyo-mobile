import { useQuery } from '@tanstack/react-query';

import { api } from './client';

type Config = {
  trendingSearches: string[];
  aiIdeas: { tr: string[]; en: string[] };
  limits?: { yearlyOfferSnoozeDays: number };
  /** Misafire giriş hatırlatma sıklığı. */
  signInPrompt?: { perDay: number; minHoursBetween: number };
};

/** Sunucudan değişen ayarlar; uygulama açıkken bir kez alınır. */
export const useConfig = () =>
  useQuery({ queryKey: ['config'], staleTime: Infinity, queryFn: ({ signal }) => api<Config>('/config', { signal }) });
