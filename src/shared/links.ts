/** Paylaşılan bağlantıların kökü; sunucudaki `/p` ve `/u` sayfalarıyla aynıdır. */
const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? process.env.EXPO_PUBLIC_API_URL ?? '';

export const profileUrl = (username: string) => `${WEB}/u/${encodeURIComponent(username)}`;
/** Gizlilik ve kurallar sayfası; boşken satırı görünmez. */
export const legalUrl = process.env.EXPO_PUBLIC_LEGAL_URL ?? '';
/** Mağaza sayfası açılınca doldurulur; boşken "Arkadaş çağır" görünmez. */
export const inviteUrl = process.env.EXPO_PUBLIC_INVITE_URL ?? '';
