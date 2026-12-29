import { Platform } from 'react-native';

import type { Language } from './settings';

/** Paylaşılan bağlantıların kökü; sunucudaki `/p` ve `/u` sayfalarıyla aynıdır. */
const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? process.env.EXPO_PUBLIC_API_URL ?? '';

export const packUrl = (id: string) => `${WEB}/p/${id}`;
export const profileUrl = (username: string) => `${WEB}/u/${encodeURIComponent(username)}`;
/** Tanıtım sitesindeki sayfalar; mağaza kayıtlarındaki adreslerle aynıdır. */
const SITE = 'https://folyosticker.app';
/** Topluluk kuralları da bu sayfada; paylaşmadan önce onaylanır. */
export const rulesUrl = (language: Language) => `${SITE}/${language === 'tr' ? 'kosullar' : 'terms'}`;
export const SUPPORT_EMAIL = 'support@folyosticker.app';
export const privacyUrl = (language: Language) => `${SITE}/${language === 'tr' ? 'gizlilik' : 'privacy'}`;
/** Mağaza sayfası açılınca doldurulur; boşken "Arkadaş çağır" görünmez. */
export const inviteUrl = process.env.EXPO_PUBLIC_INVITE_URL ?? (__DEV__ ? 'https://example.com' : '');
/** Mağazadaki puan sayfası; boşken "Bizi oyla" görünmez. */
export const rateUrl = process.env.EXPO_PUBLIC_RATE_URL ?? (__DEV__ ? 'https://example.com' : '');
/** App Store üyelikleri Apple'ın standart sözleşmesiyle satılır; Android'de kendi koşullarımız. */
export const termsUrl = (language: Language) =>
  Platform.OS === 'ios' ? 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/' : rulesUrl(language);
