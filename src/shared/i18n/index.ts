import { getLocales } from 'expo-localization';

import { type Language, useSettings } from '@/shared/settings';
import { en } from './en';
import { type Strings, tr } from './tr';

export function deviceLanguage(): Language {
  return getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en';
}

export function useLanguage(): Language {
  return useSettings((s) => s.language) ?? deviceLanguage();
}

export function useStrings(): Strings {
  return useLanguage() === 'tr' ? tr : en;
}
