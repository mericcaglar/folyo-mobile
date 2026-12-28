import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { storage } from '@/shared/storage';
import { type Guest, loadGuest } from './guest';

export type InterestId =
  | 'cats' | 'office' | 'love' | 'family' | 'sleepy' | 'hungry' | 'cool' | 'romantic';

type Session = {
  /** Uygulama silinince gider; Keychain'deki kimlikle birlikte "yeniden kuruldu mu"yu söyler. */
  launchedBefore: boolean;
  onboarded: boolean;
  interests: InterestId[];
  guest: Guest | null;
  guestFailed: boolean;
  startGuest: () => Promise<void>;
  setInterests: (interests: InterestId[]) => void;
  finishOnboarding: () => void;
};

export const useSession = create<Session>()(
  persist(
    (set, get) => ({
      launchedBefore: false,
      onboarded: false,
      interests: [],
      guest: null,
      guestFailed: false,
      startGuest: async () => {
        set({ guestFailed: false });
        try {
          const guest = await loadGuest(!get().launchedBefore);
          // Geri gelen misafire karşılama yeniden gösterilmez.
          set({ guest, launchedBefore: true, onboarded: get().onboarded || guest.restored });
        } catch {
          set({ guestFailed: true });
        }
      },
      setInterests: (interests) => set({ interests }),
      finishOnboarding: () => set({ onboarded: true }),
    }),
    {
      name: 'session',
      storage,
      // Misafir anahtarı buraya yazılmaz, yalnız SecureStore'da durur.
      partialize: ({ launchedBefore, onboarded, interests }) => ({ launchedBefore, onboarded, interests }),
    },
  ),
);
