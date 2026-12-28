import type { Strings } from '@/shared/i18n';
import { errorCode, OfflineError } from './errors';

/** Ekranın kendine özel mesajı yoksa: sunucunun genel sınırları ve bağlantı için anlaşılır cümle. */
export function problemText(error: unknown, t: Strings): string {
  if (error instanceof OfflineError) return t.offline;
  switch (errorCode(error)) {
    case 'daily_limit': return t.dailyLimit;
    case 'ai_too_many_refusals': return t.aiTooManyRefusals;
    case 'ai_busy':
    case 'ai_unavailable': return t.aiClosed;
    case 'too_many_packs': return t.tooManyPacks;
    case 'audio_too_large':
    case 'image_frames': return t.stickerTooBig;
    case 'image_format': return t.photoFailed;
    case 'banned': return t.banned;
    default: return t.actionFailed;
  }
}
