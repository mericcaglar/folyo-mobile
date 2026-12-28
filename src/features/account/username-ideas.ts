import { isUsername } from './username';

const pick = (list: string[], random: () => number) => list[Math.floor(random() * list.length)];

/** Önerilecek adlar. `taken` alınmış addır; boşsa sıfırdan uydurulur. Müsait mi diye ayrıca sorulur. */
export function usernameIdeas(taken: string | null, words: { first: string[]; second: string[] }, random = Math.random): string[] {
  const make = taken
    ? [
        () => `${taken}.${10 + Math.floor(random() * 90)}`,
        () => `${pick(words.first, random)}.${taken}`,
        () => `${taken}_${100 + Math.floor(random() * 900)}`,
      ]
    : [() => `${pick(words.first, random)}.${pick(words.second, random)}`, () => `${pick(words.first, random)}.${pick(words.second, random)}${10 + Math.floor(random() * 90)}`];
  const ideas = new Set<string>();
  for (let i = 0; i < 12 && ideas.size < 6; i++) {
    const idea = make[i % make.length]();
    if (isUsername(idea)) ideas.add(idea);
  }
  return [...ideas];
}
