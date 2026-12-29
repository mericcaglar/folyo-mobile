import type { Layer } from '@/features/editor/layers';
import { suggestEmojis } from './suggest-emojis';

const text = (value: string) => ({ type: 'text', text: value }) as Layer;
const face = (id: string) => ({ type: 'character', character: 'kedi', face: id }) as Layer;

test('yazıdan iki dilde emoji önerir', () => {
  expect(suggestEmojis([text('ÜŞÜDÜM')])).toEqual(['🥶']);
  expect(suggestEmojis([text('BİTTİM')])).toEqual(['😭']);
  expect(suggestEmojis([text('KIZGINIM!')])).toEqual(['😡']);
  expect(suggestEmojis([text('SLEEPING...')])).toEqual(['😴']);
  expect(suggestEmojis([text('NEDEN?!')])).toEqual(['🤔']);
});
test('yazı surattan önce gelir, aynısı iki kez çıkmaz', () => {
  expect(suggestEmojis([face('havali'), text('ÖLDÜM')])).toEqual(['😂', '😎']);
  expect(suggestEmojis([face('kahkaha'), text('HAHA')])).toEqual(['😂']);
});
test('anlamı belli değilse öneri yapmaz', () => {
  expect(suggestEmojis([text('BİR DAHA'), face('normal')])).toEqual([]);
  expect(suggestEmojis([])).toEqual([]);
});
