import en from './en.json';
import tr from './tr.json';

/**
 * Metinler JSON'da durur; aynı dosyalar sunucuda da vardır ve oradan güncellenebilir.
 * Şablonların parametreleri burada yazılıdır. `n` alanların `_one` ve `_other` hali olabilir.
 */
const PARAMS = {
  readyWithThis: ['n'], allOpenDetail: ['n'], gotItShort: ['n'], interestsSome: ['n'], stickers: ['n'], missing: ['n'], moreForChat: ['n'], addedToPack: ['name'], addedToPackMissing: ['name', 'n'], alreadyInPack: ['name'], packFull: ['max'], limitTitle: ['n'], limitBody: ['n'], stickersWithSound: ['n', 'sound'], stillOnly: ['n'], leftOut: ['n'],
  deleteBody: ['n'], gotIt: ['n'], peopleGotIt: ['n'], packCount: ['n'], newPacks: ['n'], blockPerson: ['name'], blocked: ['name'], unreadNotifications: ['n'],
  liveStats: ['taken', 'liked'], othersFine: ['n'], making: ['n', 'total'], addToChatCount: ['n'], whatsAppBehind: ['n'],
  cuttingMany: ['n', 'total'], cutMany: ['n'], makePackOf: ['n'], stickerNumber: ['number'],
  phoneLanguageNow: ['name'],
  videoFrom: ['start'], seconds: ['length'], rateStar: ['n'],
  aiPacksLeft: ['n'], aiStickersFree: ['n'], selfieFaces: ['n'], selfieMake: ['n'], aiDrawingName: ['name'], aiKeep: ['n'], aiUsedAll: ['n'], aiRenews: ['date', 'n'],
  tryAiPacks: ['n'], dayNumber: ['day'], cheaper: ['percent'], perkAi: ['n'], perkAiWeekly: ['n'], aMonth: ['price'], aiPackCount: ['n'], tryFree: ['days'],
  termsTrial: ['days', 'price', 'per'], termsPlain: ['price', 'per'], autoRenews: ['store'], allYoursBody: ['n'], trialEnds: ['date'], renewsOn: ['date'], endsOn: ['date'],
  afterTrial: ['n'], manageInStore: ['store'], aiPerWeek: ['n'], aiPerMonth: ['n'], confirmInStore: ['store'], yearlyBody: ['plan', 'total', 'price'], lessPercent: ['percent'], buyAiPacks: ['price'],
} as const;

export type Json = { [key: string]: string | string[] | Json };
type Param = string | number;
type Template = keyof typeof PARAMS;
type Raw = typeof tr;
type Args<T extends readonly string[]> = { [I in keyof T]: Param };
export type Strings = {
  [K in keyof Raw as K extends Template | `${Template}_${'one' | 'other'}` ? never : K]: Raw[K];
} & {
  [K in Template]: (...args: Args<(typeof PARAMS)[K]>) => string;
};

export const BUNDLED: { tr: Json; en: Json } = { tr, en };

export function compile(json: Json): Strings {
  const out: Record<string, unknown> = { ...json };
  for (const [key, names] of Object.entries(PARAMS)) {
    out[key] = (...args: Param[]) => {
      const single = names.some((name, i) => name === 'n' && String(args[i]) === '1');
      const template = (json[key] ?? json[`${key}_${single ? 'one' : 'other'}`]) as string;
      return template.replace(/\{(\w+)\}/g, (_, name) => String(args[(names as readonly string[]).indexOf(name)]));
    };
  }
  return out as Strings;
}

const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort().join();

/** Sunucudan gelen metin ancak yedekle aynı biçimdeyse kullanılır; bozuk bir dosya ekranı düşüremez. */
export function merge(base: Json, remote: unknown): Json {
  if (!remote || typeof remote !== 'object' || Array.isArray(remote)) return base;
  const out: Json = {};
  for (const [key, own] of Object.entries(base)) {
    const next = (remote as Record<string, unknown>)[key];
    if (typeof own === 'string') out[key] = typeof next === 'string' && next.trim() && placeholders(next) === placeholders(own) ? next : own;
    else if (Array.isArray(own)) out[key] = Array.isArray(next) && next.length === own.length && next.every((x) => typeof x === 'string') ? next : own;
    else out[key] = merge(own, next);
  }
  return out;
}
