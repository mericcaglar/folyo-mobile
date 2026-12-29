/** Gerçek folyo dokuları. Hepsinin biçimi aynıdır; paketin rengine en yakını seçilir. */
export const FOILS = {
  indigo: { color: '#5339CB', whole: require('@/assets/poset/indigo.webp'), body: require('@/assets/poset/govde/indigo.webp'), strip: require('@/assets/poset/serit/indigo.webp'), mirror: require('@/assets/poset/yansima/indigo.webp') },
  mor: { color: '#8456CA', whole: require('@/assets/poset/mor.webp'), body: require('@/assets/poset/govde/mor.webp'), strip: require('@/assets/poset/serit/mor.webp'), mirror: require('@/assets/poset/yansima/mor.webp') },
  mavi: { color: '#1157C1', whole: require('@/assets/poset/mavi.webp'), body: require('@/assets/poset/govde/mavi.webp'), strip: require('@/assets/poset/serit/mavi.webp'), mirror: require('@/assets/poset/yansima/mavi.webp') },
  camgobegi: { color: '#098FAD', whole: require('@/assets/poset/camgobegi.webp'), body: require('@/assets/poset/govde/camgobegi.webp'), strip: require('@/assets/poset/serit/camgobegi.webp'), mirror: require('@/assets/poset/yansima/camgobegi.webp') },
  yesil: { color: '#0BA15A', whole: require('@/assets/poset/yesil.webp'), body: require('@/assets/poset/govde/yesil.webp'), strip: require('@/assets/poset/serit/yesil.webp'), mirror: require('@/assets/poset/yansima/yesil.webp') },
  fistik: { color: '#72A213', whole: require('@/assets/poset/fistik.webp'), body: require('@/assets/poset/govde/fistik.webp'), strip: require('@/assets/poset/serit/fistik.webp'), mirror: require('@/assets/poset/yansima/fistik.webp') },
  altin: { color: '#C99303', whole: require('@/assets/poset/altin.webp'), body: require('@/assets/poset/govde/altin.webp'), strip: require('@/assets/poset/serit/altin.webp'), mirror: require('@/assets/poset/yansima/altin.webp') },
  turuncu: { color: '#C6590C', whole: require('@/assets/poset/turuncu.webp'), body: require('@/assets/poset/govde/turuncu.webp'), strip: require('@/assets/poset/serit/turuncu.webp'), mirror: require('@/assets/poset/yansima/turuncu.webp') },
  kirmizi: { color: '#BC1321', whole: require('@/assets/poset/kirmizi.webp'), body: require('@/assets/poset/govde/kirmizi.webp'), strip: require('@/assets/poset/serit/kirmizi.webp'), mirror: require('@/assets/poset/yansima/kirmizi.webp') },
  pembe: { color: '#CB3971', whole: require('@/assets/poset/pembe.webp'), body: require('@/assets/poset/govde/pembe.webp'), strip: require('@/assets/poset/serit/pembe.webp'), mirror: require('@/assets/poset/yansima/pembe.webp') },
  bakir: { color: '#A26632', whole: require('@/assets/poset/bakir.webp'), body: require('@/assets/poset/govde/bakir.webp'), strip: require('@/assets/poset/serit/bakir.webp'), mirror: require('@/assets/poset/yansima/bakir.webp') },
  gumus: { color: '#979CA8', whole: require('@/assets/poset/gumus.webp'), body: require('@/assets/poset/govde/gumus.webp'), strip: require('@/assets/poset/serit/gumus.webp'), mirror: require('@/assets/poset/yansima/gumus.webp') },
} as const;
export type FoilId = keyof typeof FOILS;
export type Foil = (typeof FOILS)[FoilId];

function hsl(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const light = (max + min) / 2;
  const hue = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { hue: hue * 60, strength: d === 0 ? 0 : d / (1 - Math.abs(2 * light - 1)) };
}

/** Bakır ile gümüş yalnız kürsüde kullanılır; soluk renkler gümüşe düşer. */
const HUES = (Object.keys(FOILS) as FoilId[]).filter((id) => id !== 'gumus' && id !== 'bakir').map((id) => ({ id, hue: hsl(FOILS[id].color).hue }));

export function foilFor(hex: string): FoilId {
  const { hue, strength } = hsl(hex);
  if (strength < 0.16) return 'gumus';
  const away = (other: number) => Math.min(Math.abs(hue - other), 360 - Math.abs(hue - other));
  return HUES.reduce((best, next) => (away(next.hue) < away(best.hue) ? next : best)).id;
}
