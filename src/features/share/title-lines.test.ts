import { titleLines } from './title-lines';

test('kısa ad ve tek kelime bölünmez', () => {
  expect(titleLines('Kahve')).toEqual(['Kahve']);
  expect(titleLines('Aşk acısı')).toEqual(['Aşk acısı']);
  expect(titleLines('Pazartesisendromu')).toEqual(['Pazartesisendromu']);
});

test('uzun ad iki dengeli satır olur', () => {
  expect(titleLines('Evin reisleri')).toEqual(['Evin', 'reisleri']);
  expect(titleLines('Annemin sabah halleri')).toEqual(['Annemin', 'sabah halleri']);
  expect(titleLines('  Bizim   ofis tayfası ')).toEqual(['Bizim ofis', 'tayfası']);
});
