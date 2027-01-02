import { Caveat_700Bold } from '@expo-google-fonts/caveat/700Bold';
import { Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded/800ExtraBold';
import { Unbounded_900Black } from '@expo-google-fonts/unbounded/900Black';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Screen } from '@/shared/ui/screen';
import { ToastHost } from '@/shared/ui/toast';
import { Body, Button } from '@/shared/ui/primitives';
import { useLanguage, useStrings, useStringsRefresh } from '@/shared/i18n';
import { ApiProvider } from '@/shared/api/query';
import { useAnalytics } from '@/features/analytics/use-analytics';
import { useProfileSync } from '@/features/people/use-profile-sync';
import { usePush } from '@/features/people/use-push';
import { usePlusSync } from '@/features/plus/use-plus';
import { Splash } from '@/features/launch/splash';
import { useMessagesSync } from '@/features/send/use-messages-sync';
import { useSession } from '@/features/session/store';
import { colors } from '@/shared/theme';
import { warmFoils } from '@/shared/warm-foils';

SplashScreen.preventAutoHideAsync();
warmFoils();

/** Bağlantıdan açılınca da altında sekmeler durur; geri dönecek yer olsun. */
export const unstable_settings = { anchor: '(tabs)' };

const sheet = {
  presentation: 'formSheet',
  sheetAllowedDetents: 'fitToContents',
  sheetGrabberVisible: true,
  sheetCornerRadius: 36,
  contentStyle: { backgroundColor: colors.sheet },
} as const;

/** Sorgu sağlayıcısının içinde çalışması gerekir. */
function PlusSync() {
  usePlusSync();
  return null;
}

export default function RootLayout() {
  const t = useStrings();
  const [fontsLoaded, fontError] = useFonts({ Unbounded_800ExtraBold, Unbounded_900Black, Caveat_700Bold });
  const { onboarded, guest, guestFailed, startGuest } = useSession();
  const ready = (fontsLoaded || fontError) && (guest || guestFailed);

  useAnalytics();
  useStringsRefresh(useLanguage());
  useMessagesSync();
  useProfileSync();
  usePush();

  useEffect(() => {
    startGuest();
  }, [startGuest]);

  const [opening, setOpening] = useState(true);
  const opened = useCallback(() => setOpening(false), []);
  const stuck = Boolean(ready && !guest);
  // Olağan açılışta sistem ekranını `Splash` kaldırır.
  useEffect(() => {
    if (stuck) SplashScreen.hide();
  }, [stuck]);

  if (!ready) return null;

  if (!guest) {
    return (
      <Screen style={{ justifyContent: 'center', gap: 20 }}>
        <Body style={{ textAlign: 'center' }}>{t.guestError}</Body>
        <Button label={t.retry} onPress={startGuest} />
      </Screen>
    );
  }

  return (
    <ApiProvider>
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding/index" />
          <Stack.Screen name="onboarding/interests" />
          <Stack.Screen name="onboarding/username" />
          <Stack.Screen name="onboarding/avatar" />
          <Stack.Screen name="onboarding/notifications" />
          <Stack.Screen name="onboarding/tracking" options={{ gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="setup" options={{ animation: 'fade_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="cut" options={{ gestureEnabled: false }} />
          <Stack.Screen name="editor" options={{ gestureEnabled: false }} />
          <Stack.Screen name="video" />
          <Stack.Screen name="incoming" options={{ animation: 'fade' }} />
          <Stack.Screen name="share-tip" options={sheet} />
          <Stack.Screen name="notify" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="clip/index" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="clip/mark" options={sheet} />
          <Stack.Screen name="leave" options={sheet} />
          <Stack.Screen name="pack/choose" />
          <Stack.Screen name="pack/emoji" options={sheet} />
          <Stack.Screen name="pack/limit" options={sheet} />
          <Stack.Screen name="pack/delete" options={sheet} />
          <Stack.Screen name="pack/menu" options={sheet} />
          <Stack.Screen name="sticker" options={sheet} />
          <Stack.Screen name="share" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="invite" />
          <Stack.Screen name="rate" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="pack/ready" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="pack/[id]" />
          <Stack.Screen name="characters/index" />
          <Stack.Screen name="characters/[id]" />
          <Stack.Screen name="characters/locked" options={sheet} />
          <Stack.Screen name="ai/index" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="ai/photo" />
          <Stack.Screen name="ai/consent" />
          <Stack.Screen name="ai/[id]" options={{ animation: 'fade' }} />
          <Stack.Screen name="ai/limit" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="plus/index" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="plus/welcome" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="plus/manage" />
          <Stack.Screen name="plus/change" options={sheet} />
          <Stack.Screen name="plus/no-ads" options={sheet} />
          <Stack.Screen name="tracking" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="ai/reward" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="plus/yearly" options={sheet} />
          <Stack.Screen name="send/index" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="send/[target]" />
          <Stack.Screen name="p/[id]" />
          <Stack.Screen name="u/[username]" />
          <Stack.Screen name="u/menu" options={sheet} />
          <Stack.Screen name="browse" />
          <Stack.Screen name="search" options={{ animation: 'fade' }} />
          <Stack.Screen name="report" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="account" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="sign-in" options={sheet} />
          <Stack.Screen name="publish/[id]" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="settings/index" />
          <Stack.Screen name="settings/profile" options={sheet} />
          <Stack.Screen name="settings/language" />
          <Stack.Screen name="settings/blocked" />
          <Stack.Screen name="settings/help" />
          <Stack.Screen name="settings/code" />
          <Stack.Screen name="settings/delete-account" />
        </Stack.Protected>
      </Stack>
      {onboarded && <PlusSync />}
      <ToastHost />
      {opening && <Splash onDone={opened} />}
    </GestureHandlerRootView>
    </ApiProvider>
  );
}
