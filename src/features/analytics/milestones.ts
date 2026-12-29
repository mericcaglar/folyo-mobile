import { isOwn, MIN_STICKERS, type Pack } from '@/features/packs/store';

/** Kişinin kendi yaptığı sticker'lar; Keşfet'ten alınanlar sayılmaz. */
const made = (packs: Pack[]) => packs.some((p) => !p.from && p.stickers.some((s) => !s.origin));
/** Sohbete gidebilecek ilk paket. */
const ready = (packs: Pack[]) => packs.some((p) => isOwn(p) && p.stickers.length >= MIN_STICKERS);

/** Paketler değişince ilk kez olanlar. */
export function milestones(before: Pack[], after: Pack[]) {
  return [
    ...(!made(before) && made(after) ? (['first_sticker'] as const) : []),
    ...(!ready(before) && ready(after) ? (['first_pack'] as const) : []),
  ];
}
