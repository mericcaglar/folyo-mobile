import type { Pack, Sticker } from '@/features/packs/store';

export type ChatApp = 'whatsapp' | 'telegram' | 'imessage';
export type Target = ChatApp | 'other';

export const targetColors: Record<Target, { background: string; text: string }> = {
  whatsapp: { background: '#25D366', text: '#06240F' },
  telegram: { background: '#2AABEE', text: '#FFFFFF' },
  imessage: { background: '#5BD769', text: '#FFFFFF' },
  other: { background: '#4A4A52', text: '#FFFFFF' },
};

/** Yüklü olmayan uygulama gizlenir. */
export const targetsFor = (os: string, installed: (app: 'whatsapp' | 'telegram') => boolean): Target[] => {
  const apps: Target[] = (['whatsapp', 'telegram'] as const).filter((app) => installed(app));
  return os === 'ios' ? [...apps, 'imessage', 'other'] : [...apps, 'other'];
};

/** Telegram, iMessage ve düz resim hareketli WebP'yi almaz. */
export function stickersFor(target: Target, pack: Pack): Sticker[] {
  return target === 'whatsapp' ? pack.stickers : pack.stickers.filter((s) => !s.animated);
}

/** WhatsApp'taki pakette olmayan yeni sticker sayısı. */
export function addedSinceWhatsApp(pack: Pack): number {
  if (!pack.inWhatsApp) return 0;
  const before = new Set(pack.inWhatsApp);
  return pack.stickers.filter((s) => !before.has(s.id)).length;
}

/** Pakete WhatsApp'a eklendikten sonra konan ya da çıkarılan sticker sayısı. */
export function changedSinceWhatsApp(pack: Pack): number {
  if (!pack.inWhatsApp) return 0;
  const added = addedSinceWhatsApp(pack);
  return added + (new Set(pack.inWhatsApp).size - (pack.stickers.length - added));
}
