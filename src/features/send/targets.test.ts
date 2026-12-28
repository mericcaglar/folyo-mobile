import type { Pack, Sticker } from '@/features/packs/store';
import { changedSinceWhatsApp, stickersFor, targetsFor } from './targets';

jest.mock('@/features/packs/store', () => ({}));

const sticker = (id: string, animated = false): Sticker => ({ id, file: `${id}.webp`, emojis: ['😂'], animated });
const pack = (stickers: Sticker[], inWhatsApp?: string[]): Pack => ({
  id: 'p', name: 'Paket', color: '#000000', stickers, createdAt: 0, updatedAt: 0, inWhatsApp,
});

test('hareketli sticker yalnız WhatsApp’a gider', () => {
  const p = pack([sticker('a'), sticker('b', true)]);
  expect(stickersFor('whatsapp', p)).toHaveLength(2);
  expect(stickersFor('telegram', p).map((s) => s.id)).toEqual(['a']);
  expect(stickersFor('other', p).map((s) => s.id)).toEqual(['a']);
});

test('iMessage yalnız iPhone’da çıkar', () => {
  expect(targetsFor('ios', () => true)).toEqual(['whatsapp', 'telegram', 'imessage', 'other']);
  expect(targetsFor('android', () => true)).not.toContain('imessage');
  expect(targetsFor('ios', (app) => app === 'telegram')).toEqual(['telegram', 'imessage', 'other']);
});

test('WhatsApp’taki kopyayla fark eklenen ve silinenleri sayar', () => {
  expect(changedSinceWhatsApp(pack([sticker('a')]))).toBe(0);
  expect(changedSinceWhatsApp(pack([sticker('a'), sticker('b')], ['a', 'b']))).toBe(0);
  expect(changedSinceWhatsApp(pack([sticker('a'), sticker('c')], ['a', 'b']))).toBe(2);
});
