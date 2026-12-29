import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect } from 'react';
import { AppState } from 'react-native';

import { ApiError } from './errors';
import { rememberFeed } from './remember';

/** Sunucunun kendi cevabıysa yeniden denenmez. `http_404` gibi kodlar ağ geçidinden gelir; sunucu yenilenirken geçicidir. */
const isFinal = (error: unknown) => error instanceof ApiError && error.status < 500 && !error.code.startsWith('http_');

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Sunucunun verdiği cevap tekrar sorunca değişmez; yalnız ağ hatası yeniden denenir.
      retry: (count, error) => !isFinal(error) && count < 2,
      // "Bağlantı yok" ekranı hemen çıksın, istek sonsuza dek beklemesin.
      networkMode: 'always',
    },
    mutations: { networkMode: 'always' },
  },
});

rememberFeed(queryClient);

onlineManager.setEventListener((setOnline) => NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)));

export function ApiProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
    return () => subscription.remove();
  }, []);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
