import { FOILS, foilFor } from './foils';

test('her folyonun kendi rengi kendisini bulur', () => {
  for (const id of ['indigo', 'mor', 'mavi', 'camgobegi', 'yesil', 'fistik', 'altin', 'turuncu', 'kirmizi', 'pembe', 'gumus'] as const) {
    expect(foilFor(FOILS[id].color)).toBe(id);
  }
});

test('paket renkleri yakın folyoya düşer', () => {
  expect(foilFor('#7A5CFF')).toBe('indigo');
  expect(foilFor('#FFC21F')).toBe('altin');
  expect(foilFor('#FFFFFF')).toBe('gumus');
  // Kırmızı renk çemberinin iki ucunda da kırmızıdır.
  expect(foilFor('#EE2F3E')).toBe('kirmizi');
});
