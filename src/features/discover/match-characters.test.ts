import { matchCharacters } from './match-characters';

const list = [{ id: 'cay', name: 'Çay' }, { id: 'ari', name: 'Arı' }, { id: 'inek', name: 'İnek' }, { id: 'kedi', name: 'Kedi' }];
const names = (term: string) => matchCharacters(term, list).map((c) => c.id);

test('Türkçe harf ve büyük küçük farkı aramayı bozmaz', () => {
  expect(names('ÇAY')).toEqual(['cay']);
  expect(names('cay')).toEqual(['cay']);
  expect(names('ari')).toEqual(['ari']);
  expect(names('inek')).toEqual(['inek']);
  expect(names('')).toHaveLength(4);
  expect(names('zürafa')).toEqual([]);
});
