import { requireNativeModule } from 'expo';

export type ChatSticker = {
  uri: string;
  emojis: string[];
  /** Yalnız WhatsApp çalar: .m4a ya da .opus, en çok 256 KB. */
  soundUri?: string;
};
export type ChatPack = {
  id: string;
  name: string;
  publisher: string;
  /** İçerik değişince değişmeli; WhatsApp yeni sticker'ları buna bakarak alır. */
  version: string;
  animated: boolean;
  stickers: ChatSticker[];
};
/**
 * `opened`: WhatsApp açıldı, sonucu bilmiyoruz (iOS hiç söylemez).
 * `added` ve `cancelled` yalnız Android'den gelir.
 */
export type WhatsAppResult = 'opened' | 'added' | 'cancelled';
export type ChatErrorCode = 'ERR_APP_MISSING' | 'ERR_REJECTED' | 'ERR_CHAT_SHARE';

type NativeChatShare = {
  isInstalled(app: 'whatsapp' | 'telegram'): boolean;
  addToWhatsApp(pack: ChatPack): Promise<WhatsAppResult>;
  addToTelegram(stickers: ChatSticker[]): Promise<void>;
  shareImages(uris: string[]): Promise<void>;
  /** Yalnız iOS: iMessage uzantısının okuduğu ortak klasörü yeniler. */
  syncMessages?(uris: string[]): Promise<void>;
};

export const chatShare = requireNativeModule<NativeChatShare>('ChatShare');
