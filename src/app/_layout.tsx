import { Caveat_700Bold } from '@expo-google-fonts/caveat/700Bold';
import { Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded/800ExtraBold';
import { Unbounded_900Black } from '@expo-google-fonts/unbounded/900Black';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Screen } from '@/shared/ui/screen';
import { ToastHost } from '@/shared/ui/toast';
import { Body, Button } from '@/shared/ui/primitives';
import { useStrings } from '@/shared/i18n';
import { useSession } from '@/features/session/store';
import { colors } from '@/shared/theme';

SplashScreen.preventAutoHideAsync();

const sheet = {
  presentation: 'formSheet',
  sheetAllowedDetents: 'fitToContents',
  sheetGrabberVisible: true,
  sheetCornerRadius: 36,
  contentStyle: { backgroundColor: colors.sheet },
} as const;

export default function RootLayout() {
  const t = useStrings();
  const [fontsLoaded, fontError] = useFonts({ Unbounded_800ExtraBold, Unbounded_900Black, Caveat_700Bold });
  const { onboarded, guest, guestFailed, startGuest } = useSession();
  const ready = (fontsLoaded || fontError) && (guest || guestFailed);

  useEffect(() => {
    startGuest();
  }, [startGuest]);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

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
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding/index" />
          <Stack.Screen name="onboarding/interests" />
          <Stack.Screen name="onboarding/notifications" />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="cut" options={{ gestureEnabled: false }} />
          <Stack.Screen name="editor" options={{ gestureEnabled: false }} />
          <Stack.Screen name="leave" options={sheet} />
          <Stack.Screen name="pack/choose" />
          <Stack.Screen name="pack/emoji" options={sheet} />
          <Stack.Screen name="pack/limit" options={sheet} />
          <Stack.Screen name="pack/delete" options={sheet} />
          <Stack.Screen name="pack/ready" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="pack/[id]" />
        </Stack.Protected>
      </Stack>
      <ToastHost />
    </GestureHandlerRootView>
  );
}
