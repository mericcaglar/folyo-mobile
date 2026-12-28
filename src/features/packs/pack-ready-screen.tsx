import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { useSignInPrompt } from '@/features/account/sign-in-prompt';
import { useNotifyAgain } from '@/features/onboarding/use-notify-again';
import { usePlusIntro } from '@/features/plus/prompts';
import { useStrings } from '@/shared/i18n';
import { Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { PackOpening } from './pack-opening';
import { usePacks } from './store';

export function PackReadyScreen() {
  const t = useStrings();
  const introducing = usePlusIntro();
  const askingNotify = useNotifyAgain(!introducing);
  useSignInPrompt(!introducing && !askingNotify);
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === id));
  const { width, height } = useWindowDimensions();
  const area = Math.min(width, height * 0.5);
  const [run, setRun] = useState(0);

  return (
    <Screen>
      <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />
      <Title size={32} style={{ textAlign: 'center', marginTop: 8 }}>{t.packReady}</Title>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 28 }}>
        {pack && (
          <Pressable accessibilityRole="button" accessibilityLabel={t.openAgain} onPress={() => setRun((n) => n + 1)}>
            <PackOpening key={run} pack={pack} area={area} />
          </Pressable>
        )}
      </View>
      <Button icon="chat" label={t.addToChat} onPress={() => router.push({ pathname: '/send', params: { id } })} />
      <Button tone="plain" label={t.toMyPacks} onPress={() => router.back()} />
    </Screen>
  );
}
