import type { Layer } from '@/features/editor/layers';
import type { FaceId } from '@/shared/characters';

/** Listedeki emojiyle anlamı tam örtüşen suratlar; ötekiler için öneri yapılmaz. */
const BY_FACE: Partial<Record<FaceId, string>> = { gulen: '😂', kahkaha: '😂', kizgin: '😡', asik: '❤️', aglayan: '😭', havali: '😎', uykulu: '😴' };

/** Sonu yıldızlı olan kelimenin başına, ötekiler tamamına bakar. */
const BY_WORD: [emoji: string, words: string][] = [
  ['🥶', 'üşü* dondum donuyo* soğuk* buz cold freez* brr*'],
  ['😴', 'uyku* uyuyo* uyuyac* yorgun* yoruldu* dk sleep* tired zzz*'],
  ['😂', 'haha* ahah* öldüm koptum komik* lol lmao dead funny'],
  ['🙄', 'öf* üf* bıktım whatever'],
  ['😭', 'bittim ağla* ağlı* üzgün* üzüldü* sad cry*'],
  ['😡', 'yeter* kızgın* kızdım sinir* enough angry'],
  ['❤️', 'aşk aşkım* bayıldım seviyo* canım* kalp* love* obsessed'],
  ['😎', 'hallettim havalı* kral* cool boss handled'],
  ['🤔', 'neden acaba hmm* why'],
  ['🐶', 'köpek* hav dog dogs puppy woof'],
];

/** İki dilde de büyük harfle yazılan i ve ı aynı sayılır. */
const plain = (text: string) => text.replace(/[İIı]/g, 'i').toLowerCase();

/** Sticker'ın yazısından, sonra karakterin suratından çıkan emojiler. */
export function suggestEmojis(layers: Layer[]): string[] {
  const found = layers.flatMap((layer) => {
    if (layer.type !== 'text') return [];
    const words = plain(layer.text).split(/[\s.,!?…'’"-]+/).filter(Boolean);
    return BY_WORD.filter(([, list]) => plain(list).split(' ').some((w) => words.some((word) => (w.endsWith('*') ? word.startsWith(w.slice(0, -1)) : word === w)))).map(([emoji]) => emoji);
  });
  const faces = layers.flatMap((layer) => (layer.type === 'character' ? (BY_FACE[layer.face] ?? []) : []));
  return [...new Set([...found, ...faces])].slice(0, 2);
}
