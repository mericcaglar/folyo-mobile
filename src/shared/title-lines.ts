/** Tombul yazıda (Unbounded Black) harflerin eni, punto cinsinden; fontun kendi ölçüsüdür. */
const WIDTHS: [number, string][] = [
  [0.3, " ıijl.,'’"], [0.4, 'Iİ!-'], [0.6, 'frt1_'], [0.7, 'z?'], [0.8, 'bcçegğhknoöpqsşuüvxyEFJLPTZ57'],
  [0.9, 'adBCÇDKRSŞUÜX0234689'], [1, 'AGĞHNOÖQVY&'], [1.2, 'mw@'], [1.4, 'MW'],
];
const WIDTH = new Map(WIDTHS.flatMap(([width, letters]) => Array.from(letters, (letter) => [letter, width] as const)));
/** Listede olmayan harf ve emoji. */
const UNKNOWN = 1.3;
const ELLIPSIS = '…';

/** Satırın 1 puntodaki eni. `spacing`: harf aralığı, punto cinsinden. */
export const lineWidth = (line: string, spacing = 0) =>
  Array.from(line).reduce((sum, letter) => sum + (letter === ELLIPSIS ? 0.9 : (WIDTH.get(letter) ?? UNKNOWN)) + spacing, 0);

/** Adı en çok iki dengeli satıra böler; tek kelime bölünmez. */
export function titleLines(title: string): string[] {
  const words = title.trim().split(/\s+/);
  if (words.length < 2 || title.trim().length <= 9) return [words.join(' ')];
  const options = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length));
  return options.reduce((best, next) => (longest(next) < longest(best) ? next : best));
}

/** Adı verilen ene sığdırır: önce küçültür, okunmayacak kadar küçülecekse sonunu keser. */
export function fitTitle(title: string, { width, size, spacing, smallest = 0.45 }: { width: number; size: number; spacing: number; /** En küçük punto, `size`a oranı. */ smallest?: number }) {
  const least = size * smallest;
  const lines = titleLines(title).map((line) => {
    if (lineWidth(line, spacing) * least <= width) return line;
    const letters = Array.from(line);
    while (letters.length > 1 && lineWidth(letters.join('') + ELLIPSIS, spacing) * least > width) letters.pop();
    return letters.join('').trimEnd() + ELLIPSIS;
  });
  const widest = Math.max(0.1, ...lines.map((line) => lineWidth(line, spacing)));
  return { lines, size: Math.min(size, width / widest) };
}
