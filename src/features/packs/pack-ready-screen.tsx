import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { useSignInPrompt } from '@/features/account/sign-in-prompt';
import { useNotifyAgain } from '@/features/onboarding/use-notify-again';
import { usePlusIntro } from '@/features/plus/prompts';
import { useStrings } from '@/shared/i18n';
import { gutter } from '@/shared/theme';
import { Glow } from '@/shared/ui/glow';
import { Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { PackOpening, STAGE } from './pack-opening';
import { usePacks } from './store';

export function PackReadyScreen() {
  const t = useStrings();
  const introducing = usePlusIntro();
  const askingNotify = useNotifyAgain(!introducing);
  useSignInPrompt(!introducing && !askingNotify);
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === id));
  const { width, height } = useWindowDimensions();
  // Kısa telefonda sahne küçülür; başlık ve düğmeler hep sığar.
  const scale = Math.min((width - gutter * 2) / STAGE.width, (height - 380) / STAGE.height, 1.1);
  const [run, setRun] = useState(0);

  return (
    <Screen>
      {pack && <Glow color={pack.color} opacity={0.47} y="40%" />}
      <TopBar
        left={<IconButton name="close" label={t.close} onPress={() => router.back()} />}
        right={<IconButton name="share" label={t.share} onPress={() => router.push({ pathname: '/share', params: { id } })} />}
      />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
        {pack && (
          <Pressable accessibilityRole="button" accessibilityLabel={t.openAgain} onPress={() => setRun((n) => n + 1)}>
            <PackOpening key={run} pack={pack} scale={scale} />
          </Pressable>
        )}
      </View>
      <Title size={28} style={{ textAlign: 'center', marginTop: 18, marginBottom: 24 }}>{t.packReady}</Title>
      <View style={{ gap: 9 }}>
        <Button label={t.addToChat} onPress={() => router.push({ pathname: '/send', params: { id } })} />
        <View style={{ flexDirection: 'row', gap: 9 }}>
          <Button tone="secondary" icon="share" label={t.share} onPress={() => router.push({ pathname: '/share', params: { id } })} style={{ flex: 1, paddingHorizontal: 12 }} />
          <Button tone="secondary" icon="globe" label={t.postIt} onPress={() => router.push({ pathname: '/publish/[id]', params: { id } })} style={{ flex: 1, paddingHorizontal: 12 }} />
        </View>
      </View>
    </Screen>
  );
}
