import { useIsPlus } from '@/features/plus/use-plus';
import { type Config, useConfig } from '@/shared/api/config';
import { useExtraPacks } from './extra-packs';
import { isOwn, MAX_STICKERS, type Pack, usePacks } from './store';

/** Sunucu ayarı gelmezse geçerli olanlar. */
const FREE_PACKS = 3;
const TAKEN_PER_PACK = 10;

/** Sayılar sunucudan değişir; 0 "sınır yok" demektir. `takenPerPack`: Keşfet'ten tek tek alınanlar paketi en çok buraya kadar doldurur. */
export function readLimits(limits: Config['limits']) {
  const free = limits?.freePacks ?? FREE_PACKS;
  const taken = limits?.takenPerPack ?? TAKEN_PER_PACK;
  return { freePacks: free > 0 ? free : Infinity, takenPerPack: taken > 0 ? Math.min(taken, MAX_STICKERS) : MAX_STICKERS };
}

export function usePackLimits() {
  const limits = readLimits(useConfig().data?.limits);
  const plus = useIsPlus();
  const own = usePacks((s) => s.packs.filter(isOwn).length);
  /** `freePacks` reklamla açılanları da sayar. `full`: bedava kullanıcı yeni paket açamaz. */
  const freePacks = limits.freePacks + useExtraPacks((s) => s.count);
  return { ...limits, freePacks, full: !plus && own >= freePacks };
}

/** Tek tek alınan sticker'ın gireceği paketler. */
export const roomForTaken = (packs: Pack[], takenPerPack: number) => packs.filter((p) => isOwn(p) && p.stickers.length < takenPerPack);
