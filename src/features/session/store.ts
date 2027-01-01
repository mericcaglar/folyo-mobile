import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { googleSignIn } from '@/modules/google-sign-in';
import { dropSession, setGuest } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';
import { currentLanguage } from '@/shared/i18n';
import { storage } from '@/shared/storage';
import { forgetGuest, type Guest, loadGuest } from './guest';

export type InterestId =
  | 'cats' | 'office' | 'love' | 'family' | 'sleepy' | 'hungry' | 'cool' | 'romantic';

/** Yoksa Google bir sonraki girişte aynı hesabı kendiliğinden seçebilir. Olmaması çıkışı durdurmaz. */
const forgetGoogle = () => googleSignIn?.signOutAsync().catch((error) => console.warn('Google hesabı unutulamadı', error));

type Session = {
  /** Uygulama silinince gider; Keychain'deki kimlikle birlikte "yeniden kuruldu mu"yu söyler. */
  launchedBefore: boolean;
  onboarded: boolean;
  /** Bildirime "Şimdi değil" dedi; 3. paketten sonra bir kez daha sorulur. */
  askNotifyLater: boolean;
  interests: InterestId[];
  guest: Guest | null;
  guestFailed: boolean;
  startGuest: () => Promise<void>;
  /** Hesaptan çıkınca bu telefonun misafirine dönülür. */
  signOut: () => Promise<void>;
  /** Sunucu hesabı sildikten sonra çağrılır; telefon yeni bir misafirle açılır. */
  startOver: () => Promise<void>;
  setInterests: (interests: InterestId[]) => void;
  setAskNotifyLater: (askNotifyLater: boolean) => void;
  finishOnboarding: () => void;
  /** Yalnız geliştirmede: karşılamayı baştan gösterir. */
  replayOnboarding: () => void;
};

export const useSession = create<Session>()(
  persist(
    (set, get) => ({
      launchedBefore: false,
      onboarded: false,
      askNotifyLater: false,
      interests: [],
      guest: null,
      guestFailed: false,
      startGuest: async () => {
        set({ guestFailed: false });
        try {
          const guest = await loadGuest(!get().launchedBefore);
          setGuest({ secret: guest.key, locale: currentLanguage() });
          // Geri gelen misafire karşılama yeniden gösterilmez.
          set({ guest, launchedBefore: true, onboarded: get().onboarded || guest.restored });
        } catch {
          set({ guestFailed: true });
        }
      },
      signOut: async () => {
        await dropSession();
        await forgetGoogle();
        queryClient.clear();
      },
      startOver: async () => {
        await dropSession();
        await forgetGuest();
        await forgetGoogle();
        queryClient.clear();
        await get().startGuest();
      },
      setInterests: (interests) => set({ interests }),
      setAskNotifyLater: (askNotifyLater) => set({ askNotifyLater }),
      finishOnboarding: () => set({ onboarded: true }),
      replayOnboarding: () => set({ onboarded: false }),
    }),
    {
      name: 'session',
      storage,
      // Misafir anahtarı buraya yazılmaz, yalnız SecureStore'da durur.
      partialize: ({ launchedBefore, onboarded, askNotifyLater, interests }) => ({ launchedBefore, onboarded, askNotifyLater, interests }),
    },
  ),
);
