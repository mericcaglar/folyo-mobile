import type { CharacterId, FaceId } from '@/shared/characters';

/** Sahne birimi: 350 x 372. Konumlar katmanın merkezidir, ekran boyundan bağımsızdır. */
export const STAGE = { width: 350, height: 372 };
export const PHOTO_SIZE = 286;
export const CHARACTER_SIZE = 124;
export const MAX_TEXT = 14;

export type Placement = { x: number; y: number; scale: number; rotation: number };
type Base = Placement & { id: string; flipped: boolean };
export type EdgeId = 0 | 1 | 2 | 3;
export const EDGE_COLORS = ['#FFFFFF', '#0F0F11', '#C6FF3D', null] as const;
export const TEXT_COLORS = ['#FFFFFF', '#0F0F11', '#FF3B5C', '#FFD23F', '#30D158', '#5C6BFF', '#FF6FB0'] as const;
export const TEXT_SIZES = [40, 38, 50] as const;

export type PhotoLayer = Base & {
  type: 'photo'; uri: string; width: number; height: number; edge: EdgeId;
  /** Kesilmeden önceki fotoğraf; "Yeniden kes" bunu açar. Eski taslaklarda yoktur. */
  original?: { uri: string; width: number; height: number };
};
export type CharacterLayer = Base & { type: 'character'; character: CharacterId; face: FaceId };
export type TextLayer = Base & { type: 'text'; text: string; color: string; font: 0 | 1 | 2; style: 0 | 1 | 2 };
export type Layer = PhotoLayer | CharacterLayer | TextLayer;
/** Boş yazı çizilmez. */
export const isFilled = (layer: Layer) => layer.type !== 'text' || Boolean(layer.text);
/** Karakterin altına gelen beyaz, konturlu yazı. */
export const wordLayer = (text: string, x: number, y: number, scale: number): TextLayer => ({
  id: 'word', type: 'text', text, color: TEXT_COLORS[0], font: 0, style: 0, x, y, scale, rotation: 0, flipped: false,
});

export type Size = { width: number; height: number };

const LIGHT = new Set(['#FFFFFF', '#FFD23F', '#30D158', '#FF6FB0']);
/** Kontur ve kutu üstündeki yazı için okunur karşıt renk. */
export const contrast = (color: string) => (LIGHT.has(color) ? '#0F0F11' : '#FFFFFF');

export const clampScale = (scale: number) => {
  'worklet';
  return Math.min(3, Math.max(0.3, scale));
};

/** Merkez sahnenin dışına çıkmaz; katman hep geri tutulabilir. */
export const clampCenter = (x: number, y: number) => {
  'worklet';
  return { x: Math.min(STAGE.width, Math.max(0, x)), y: Math.min(STAGE.height, Math.max(0, y)) };
};

/** Düze 4 dereceden yakınsa düze oturur. */
export const snapRotation = (rotation: number) => {
  'worklet';
  const quarter = Math.PI / 2;
  const nearest = Math.round(rotation / quarter) * quarter;
  return Math.abs(rotation - nearest) < (4 * Math.PI) / 180 ? nearest : rotation;
};

/** Sahne noktasını katmanın kendi (dönmemiş, merkezli) eksenine çevirir. */
export const toLocal = (p: Placement, x: number, y: number) => {
  'worklet';
  const dx = x - p.x;
  const dy = y - p.y;
  const cos = Math.cos(-p.rotation);
  const sin = Math.sin(-p.rotation);
  return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
};

/** En üstteki katmandan başlar. */
export const hitTest = (items: (Placement & Size & { id: string })[], x: number, y: number) => {
  'worklet';
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    const local = toLocal(item, x, y);
    const halfWidth = Math.max(22, (item.width * item.scale) / 2);
    const halfHeight = Math.max(22, (item.height * item.scale) / 2);
    if (Math.abs(local.x) <= halfWidth && Math.abs(local.y) <= halfHeight) return item;
  }
  return null;
};

/** Dönmüş katmanların hepsini içine alan kutu. */
export function unionBounds(items: (Placement & Size)[], padding: number) {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const item of items) {
    const w = (item.width / 2 + padding) * item.scale;
    const h = (item.height / 2 + padding) * item.scale;
    const cos = Math.abs(Math.cos(item.rotation));
    const sin = Math.abs(Math.sin(item.rotation));
    const halfWidth = w * cos + h * sin;
    const halfHeight = w * sin + h * cos;
    box.left = Math.min(box.left, item.x - halfWidth);
    box.right = Math.max(box.right, item.x + halfWidth);
    box.top = Math.min(box.top, item.y - halfHeight);
    box.bottom = Math.max(box.bottom, item.y + halfHeight);
  }
  return { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
}

export type History = { past: Layer[][]; now: Layer[]; future: Layer[][] };
const LIMIT = 40;
export const record = (h: History, now: Layer[]): History => ({ past: [...h.past, h.now].slice(-LIMIT), now, future: [] });
export const undo = (h: History): History => {
  const now = h.past.at(-1);
  return now ? { past: h.past.slice(0, -1), now, future: [h.now, ...h.future] } : h;
};
export const redo = (h: History): History => {
  const [now, ...future] = h.future;
  return now ? { past: [...h.past, h.now], now, future } : h;
};
