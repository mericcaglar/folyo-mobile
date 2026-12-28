import { Platform } from 'react-native';

/** Paylaşılan bağlantıların kökü; sunucudaki `/p` ve `/u` sayfalarıyla aynıdır. */
const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? process.env.EXPO_PUBLIC_API_URL ?? '';

export const packUrl = (id: string) => `${WEB}/p/${id}`;
export const profileUrl = (username: string) => `${WEB}/u/${encodeURIComponent(username)}`;
/** Gizlilik ve kurallar sayfası; boşken satırı görünmez. */
export const legalUrl = process.env.EXPO_PUBLIC_LEGAL_URL ?? (__DEV__ ? 'https://example.com' : '');
/** Mağaza sayfası açılınca doldurulur; boşken "Arkadaş çağır" görünmez. */
export const inviteUrl = process.env.EXPO_PUBLIC_INVITE_URL ?? (__DEV__ ? 'https://example.com' : '');
/** Mağazadaki puan sayfası; boşken "Bizi oyla" görünmez. */
export const rateUrl = process.env.EXPO_PUBLIC_RATE_URL ?? (__DEV__ ? 'https://example.com' : '');
/** App Store üyelikleri Apple'ın standart sözleşmesiyle satılır. */
export const termsUrl = Platform.OS === 'ios' ? 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/' : '';
