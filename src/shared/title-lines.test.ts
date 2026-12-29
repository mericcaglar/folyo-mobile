import { fitTitle, lineWidth, titleLines } from './title-lines';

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

describe('fitTitle', () => {
  const box = { width: 160, size: 24, spacing: -0.05 };
  test.each(['Kedi', 'WWWWWWWWWWWWWWWWWWWWWWWW', 'Muvaffakiyetsizleştiricileştiriveremeyebileceklerimizdenmişsinizcesine', 'Mmmm Wwww Mmmm Wwww Mmmm Wwww Mmmm', '😂😂😂😂😂😂😂😂😂😂😂😂😂😂😂😂'])('%s taşmaz', (title) => {
    const { lines, size } = fitTitle(title, box);
    expect(lines.length).toBeLessThanOrEqual(2);
    for (const line of lines) expect(lineWidth(line, box.spacing) * size).toBeLessThanOrEqual(box.width + 0.01);
    expect(size).toBeGreaterThanOrEqual(box.size * 0.45 - 0.01);
  });
  test('kısa ad kesilmez ve küçülmez', () => {
    expect(fitTitle('Kedi', box)).toEqual({ lines: ['Kedi'], size: 24 });
  });
});
