import type { Strings } from '@/shared/i18n';
import { haptic } from '@/shared/haptics';
import { toastDone } from '@/shared/ui/toast';
import { MIN_STICKERS, usePacks } from './store';

/** Sticker'ın hangi pakete girdiğini ve sohbet için kaç tane daha gerektiğini söyler. */
export function toastAdded(packId: string, t: Strings) {
  const pack = usePacks.getState().packs.find((p) => p.id === packId);
  if (!pack) return;
  const missing = MIN_STICKERS - pack.stickers.length;
  haptic.success();
  toastDone(missing > 0 ? t.addedToPackMissing(pack.name, missing) : t.addedToPack(pack.name));
}
