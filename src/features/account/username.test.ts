import { cleanUsername, isUsername } from './username';

test('Türkçe harf, boşluk ve büyük harf düzeltilir', () => {
  expect(cleanUsername('Şöför Ali')).toBe('soforali');
  expect(cleanUsername('IŞIK_İnci.9!')).toBe('isik_inci.9');
  expect(cleanUsername('a'.repeat(40))).toHaveLength(24);
});
test('sunucunun kabul etmeyeceği ad geçmez', () => {
  expect(isUsername('ab')).toBe(false);
  expect(isUsername('.abc')).toBe(false);
  expect(isUsername('abc_')).toBe(false);
  expect(isUsername('ornek.gozluk')).toBe(true);
});
