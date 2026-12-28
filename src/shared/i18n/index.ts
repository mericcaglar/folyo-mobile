import { getLocales } from 'expo-localization';

import { type Language, useSettings } from '@/shared/settings';
import type { Strings } from './catalog';
import { catalog, useRemoteStrings } from './remote';

export { useStringsRefresh } from './remote';
export type { Strings } from './catalog';

export function deviceLanguage(): Language {
  return getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en';
}

export function useLanguage(): Language {
  return useSettings((s) => s.language) ?? deviceLanguage();
}

/** Bileşen dışında kullanmak için. */
export const currentLanguage = (): Language => useSettings.getState().language ?? deviceLanguage();

export function useStrings(): Strings {
  const language = useLanguage();
  return catalog(language, useRemoteStrings((s) => s[language]));
}
