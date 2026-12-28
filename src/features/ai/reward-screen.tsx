import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { useEarn } from '@/features/ads/use-earn';
import { CAN_BUY } from '@/features/plus/store';
import { queryClient } from '@/shared/api/query';
import { useStrings } from '@/shared/i18n';
import { appear } from '@/shared/motion';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Floating } from '@/shared/ui/living';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';

/** Bir reklam karşılığı bir AI sticker. */
export function AiRewardScreen() {
  const t = useStrings();
  const still = useReducedMotion();
  const { busy, start } = useEarn('ai_sticker');
  const [given, setGiven] = useState(false);
  async function watch() {
    if (!(await start())) return;
    await queryClient.invalidateQueries({ queryKey: ['ai', 'quota'] });
    setGiven(true);
  }
  return (
    <Screen>
      <Glow color="#7A5CFF" opacity={0.3} y="36%" />
      <TopBar left={<IconButton name="close" label={t.close} disabled={busy} onPress={() => router.back()} />} />
      <Animated.View key={String(given)} entering={still ? undefined : appear()} style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Floating><Character id="robot" face={given ? 'kahkaha' : 'gulen'} size={230} /></Floating>
        <Title size={30} style={{ textAlign: 'center', marginTop: 8 }}>{given ? t.rewardTitle : t.adForSticker}</Title>
        <Body style={{ textAlign: 'center', marginTop: 10 }}>{given ? t.rewardBody : t.adForStickerBody}</Body>
      </Animated.View>
      {given ? <Button label={t.drawNow} onPress={() => router.dismissTo('/ai')} /> : (
        <View style={{ gap: 8 }}>
          <Button icon="play" label={t.watchAd} disabled={busy} onPress={watch} />
          {CAN_BUY && <Button tone="plain" label={t.noAdsPlus} disabled={busy} onPress={() => router.replace('/plus')} />}
        </View>
      )}
    </Screen>
  );
}
