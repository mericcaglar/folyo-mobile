import { haptic } from '@/shared/haptics';

let last = 0;

/** Bağlantı kopunca bir kez titrer; aynı anda hata gösteren öbür listeler sessiz kalır. */
export function buzzLost() {
  if (Date.now() - last < 3000) return;
  last = Date.now();
  haptic.error();
}
