import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { storage } from './storage';

export type Language = 'tr' | 'en';

type Settings = {
  haptics: boolean;
  /** Sesli sticker'lar görününce çalsın mı; kapalıyken dokununca çalar. */
  autoplaySound: boolean;
  /** null ise telefonun dili. */
  language: Language | null;
};

export const useSettings = create<Settings>()(
  persist((): Settings => ({ haptics: true, autoplaySound: true, language: null }), { name: 'settings', storage }),
);

export const updateSettings = (next: Partial<Settings>) => useSettings.setState(next);
