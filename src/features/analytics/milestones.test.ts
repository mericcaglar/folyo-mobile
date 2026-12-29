import type { Pack, Sticker } from '@/features/packs/store';
import { milestones } from './milestones';

const sticker = (id: string, more: Partial<Sticker> = {}): Sticker => ({ id, file: `${id}.webp`, emojis: [], ...more });
const pack = (stickers: Sticker[], more: Partial<Pack> = {}): Pack => ({ id: 'p', name: 'P', color: '#fff', stickers, createdAt: 0, updatedAt: 0, ...more });
const three = [sticker('a'), sticker('b'), sticker('c')];

test('ilk sticker, sonra üçüncüsünde ilk paket sayılır', () => {
  expect(milestones([], [pack(three.slice(0, 1))])).toEqual(['first_sticker']);
  expect(milestones([pack(three.slice(0, 2))], [pack(three)])).toEqual(['first_pack']);
  expect(milestones([pack(three)], [pack([...three, sticker('d')])])).toEqual([]);
});

test('üç sticker birden kaydedilince ikisi de sayılır', () => {
  expect(milestones([], [pack(three)])).toEqual(['first_sticker', 'first_pack']);
});

test("Keşfet'ten alınan paket ve sticker sayılmaz", () => {
  expect(milestones([], [pack(three, { from: { packId: 'x', username: null } })])).toEqual([]);
  expect(milestones([], [pack([sticker('a', { origin: 'x' })], { singles: true })])).toEqual([]);
});
