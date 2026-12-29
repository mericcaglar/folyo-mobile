/** Adı en çok iki dengeli satıra böler; tek kelime bölünmez. */
export function titleLines(title: string): string[] {
  const words = title.trim().split(/\s+/);
  if (words.length < 2 || title.trim().length <= 9) return [words.join(' ')];
  const options = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length));
  return options.reduce((best, next) => (longest(next) < longest(best) ? next : best));
}
