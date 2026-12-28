import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import type { CharacterId, FaceId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { appear } from '@/shared/motion';
import { colors, hologram } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { aiPacksOf } from './plans';
import { planOf } from './store';
import { remindBeforeTrialEnds } from './trial-reminder';

/** 350 genişliğe göre yer, boy ve açı. */
const CROWD: { id: CharacterId; face: FaceId; x: number; y: number; size: number; turn: number; front?: boolean }[] = [
  { id: 'ayi', face: 'asik', x: -24, y: 30, size: 170, turn: -12 }, { id: 'penguen', face: 'havali', x: 206, y: 20, size: 160, turn: 12 },
  { id: 'panda', face: 'kahkaha', x: 50, y: 100, size: 250, turn: 0, front: true },
  { id: 'robot', face: 'gulen', x: -26, y: 230, size: 138, turn: -10 }, { id: 'avokado', face: 'kahkaha', x: 234, y: 226, size: 146, turn: 10 },
];

export function PlusWelcomeScreen() {
  const t = useStrings();
  const still = useReducedMotion();
  const params = useLocalSearchParams<{ plan?: string; trial?: string }>();
  const plan = planOf(params.plan);
  const trial = Number(params.trial) || 0;
  const { width, height } = useWindowDimensions();
  const k = Math.min((width - 40) / 350, (height * 0.5) / 400);

  useEffect(() => {
    if (!trial) return;
    const timer = setTimeout(() => {
      remindBeforeTrialEnds(trial, t.trialEndingTitle, t.trialEndingBody).catch((error) => console.warn('Deneme hatırlatması kurulamadı', error));
    }, 900);
    return () => clearTimeout(timer);
  }, [trial, t]);

  return (
    <Screen>
      <LinearGradient colors={hologram} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 350 * k, height: 390 * k }}>
          {CROWD.map(({ id, face, x, y, size, turn, front }, i) => (
            <Animated.View key={id} entering={still ? undefined : appear(i * 60)} style={{ position: 'absolute', left: x * k, top: y * k, zIndex: front ? 1 : 0 }}>
              <Character id={id} face={face} size={size * k} style={{ transform: [{ rotate: `${turn}deg` }] }} />
            </Animated.View>
          ))}
        </View>
      </View>
      <Title size={38} style={styles.title}>{t.allYours}</Title>
      <Body style={styles.body}>{plan ? t.allYoursBody(aiPacksOf(plan, trial > 0)) : t.allYoursRestored}</Body>
      <Button background={colors.background} color={colors.text} label={t.makeAiPack} onPress={() => router.replace('/ai')} />
      <Button tone="plain" color={colors.background} label={t.continueFolyo} onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.background, textAlign: 'center' },
  body: { color: colors.background, fontWeight: '600', textAlign: 'center', marginTop: 10, marginBottom: 26 },
});
