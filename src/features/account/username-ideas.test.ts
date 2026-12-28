import { usernameIdeas } from './username-ideas';

const words = { first: ['uykulu', 'mavi'], second: ['koala', 'terlik'] };

test('öneriler geçerli ve birbirinden farklı', () => {
  for (const taken of [null, 'kedi']) {
    const ideas = usernameIdeas(taken, words);
    expect(ideas.length).toBeGreaterThanOrEqual(3);
    expect(new Set(ideas).size).toBe(ideas.length);
  }
});
test('alınmış ad önerinin içinde kalır, uzunluk sınırı aşılmaz', () => {
  expect(usernameIdeas('kedi', words).every((idea) => idea.includes('kedi'))).toBe(true);
  expect(usernameIdeas('a'.repeat(24), words)).toEqual([]);
});
