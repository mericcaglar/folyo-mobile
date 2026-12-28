import { leftToday } from './extra-packs';
import { readLimits, roomForTaken } from './limits';
import { isOwn, MAX_STICKERS, newSticker, usePacks } from './store';

jest.mock('@/shared/storage', () => ({ storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } }));
jest.mock('@/features/plus/use-plus', () => ({ useIsPlus: () => false }));
jest.mock('@/shared/api/config', () => ({ useConfig: () => ({}) }));
jest.mock('@/features/ads/rewarded', () => ({ watchAd: jest.fn() }));
jest.mock('@/features/ads/start', () => ({ HAS_REWARDED: true }));
jest.mock('@/features/people/api', () => ({ useMe: () => ({}) }));
jest.mock('@/shared/haptics', () => ({ haptic: {} }));
jest.mock('@/shared/i18n', () => ({ useStrings: () => ({}) }));
jest.mock('@/shared/ui/toast', () => ({ toast: jest.fn() }));
jest.mock('@/shared/files', () => ({ deleteStickerFile: jest.fn() }));
let mockCount = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `id-${mockCount++}` }));

const add = () => usePacks.getState().addSingle(newSticker('a.webp', ['😂']), 'Tekliler');

test('tekliler tek pakette birikir ve paket sınırına girmez', () => {
  usePacks.setState({ packs: [] });
  expect(add()).toBe(add());
  const { packs } = usePacks.getState();
  expect(packs).toHaveLength(1);
  expect(packs[0].stickers).toHaveLength(2);
  expect(packs.filter(isOwn)).toHaveLength(0);
});

test('dolunca yeni bir tekliler paketi açılır', () => {
  usePacks.setState({ packs: [] });
  for (let i = 0; i <= MAX_STICKERS; i++) add();
  const { packs } = usePacks.getState();
  expect(packs.map((p) => [p.name, p.stickers.length])).toEqual([['Tekliler 2', 1], ['Tekliler', MAX_STICKERS]]);
});

test('paketsiz paylaşılan sticker yerini kendi üstünde saklar', () => {
  usePacks.setState({ packs: [] });
  const id = add();
  const before = usePacks.getState().packs[0];
  const published = { id: 'uzak', category: 'komik', stickers: {} };
  usePacks.getState().publishSticker(id, before.stickers[0].id, published);
  const after = usePacks.getState().packs[0];
  expect(after.stickers[0].published).toEqual(published);
  expect(after.updatedAt).toBe(before.updatedAt);
});

test('tek tek alınan sticker 10 dolmamış kendi paketine girer', () => {
  usePacks.setState({ packs: [] });
  const fill = (n: number) => Array.from({ length: n }, () => newSticker('a.webp', ['😂']));
  const { createPack, saveTaken } = usePacks.getState();
  createPack('Dolu', '#fff', fill(10));
  createPack('Eski', '#fff', fill(12));
  const open = createPack('Yerli', '#fff', fill(9));
  saveTaken({ name: 'Başkasının', color: '#fff', stickers: fill(2), from: { packId: 'x', username: null } });
  add();
  expect(roomForTaken(usePacks.getState().packs, 10).map((p) => p.id)).toEqual([open]);
});

test('paket sınırları sunucudan değişir, 0 sınırı kaldırır', () => {
  expect(readLimits(undefined)).toEqual({ freePacks: 3, takenPerPack: 10 });
  expect(readLimits({ yearlyOfferSnoozeDays: 90, freePacks: 5, takenPerPack: 99 })).toEqual({ freePacks: 5, takenPerPack: MAX_STICKERS });
  expect(readLimits({ yearlyOfferSnoozeDays: 90, freePacks: 0, takenPerPack: 0 })).toEqual({ freePacks: Infinity, takenPerPack: MAX_STICKERS });
});

test('reklamla paket günde sınırlı sayıda açılır, ertesi gün yenilenir', () => {
  const now = new Date(2026, 11, 28, 12).getTime();
  const DAY = 86_400_000;
  expect(leftToday([], 2, now)).toBe(2);
  expect(leftToday([now - DAY, now - 1000], 2, now)).toBe(1);
  expect(leftToday([now - 2000, now - 1000], 2, now)).toBe(0);
  expect(leftToday([now - 2000, now - 1000], 2, now + DAY)).toBe(2);
  expect(leftToday([], 0, now)).toBe(0);
});
