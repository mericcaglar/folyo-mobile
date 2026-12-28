import { useEffect } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Language } from '@/shared/settings';
import { storage } from '@/shared/storage';
import { BUNDLED, compile, type Json, merge, type Strings } from './catalog';

type Saved = { version: string; strings: Json };

export const useRemoteStrings = create<Partial<Record<Language, Saved>>>()(persist(() => ({}), { name: 'i18n', storage }));

const cache = new Map<Language, { saved: Saved | undefined; strings: Strings }>();

export function catalog(language: Language, saved: Saved | undefined): Strings {
  const known = cache.get(language);
  if (known && known.saved === saved) return known.strings;
  const strings = compile(merge(BUNDLED[language], saved?.strings));
  cache.set(language, { saved, strings });
  return strings;
}

/** Açılışı bekletmez; ağ yoksa ya da uç kapalıysa eldeki metinler kalır. */
async function refresh(language: Language) {
  const base = process.env.EXPO_PUBLIC_API_URL;
  if (!base) return;
  const version = useRemoteStrings.getState()[language]?.version;
  const response = await fetch(`${base}/i18n/${language}`, { headers: version ? { 'If-None-Match': `"${version}"` } : {} });
  if (response.status !== 200) return;
  const next = (await response.json()) as { version?: unknown; strings?: unknown };
  if (typeof next.version !== 'string' || next.version === version || !next.strings) return;
  useRemoteStrings.setState({ [language]: { version: next.version, strings: next.strings as Json } });
}

export function useStringsRefresh(language: Language) {
  useEffect(() => {
    refresh(language).catch(() => {});
  }, [language]);
}
