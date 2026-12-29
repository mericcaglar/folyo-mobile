import * as Notifications from 'expo-notifications';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedReaction, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { registerDevice } from '@/features/people/use-push';
import { type FaceId } from '@/shared/characters';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { EASE_IN_OUT, EASE_OUT } from '@/shared/motion';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { type Job, notifyWhenDone } from './api';
import { PeelDisc } from './peel-disc';
import { styleColor } from './save';

const MOODS: FaceId[] = ['kizgin', 'saskin', 'uykulu', 'havali'];
const DISC = 336;
/** Son sticker gelene kadar soyulma burada bekler. */
const ALMOST = 0.93;
const TICKS = 14;

/**
 * Çizim sürerken holo sticker yavaş yavaş soyulur; altında önce karakter, sonra biten son sticker görünür.
 * Çizim bitince uçup gider ve `onEnd` çağrılır.
 */
export function Waiting({ job, onEnd }: { job: Job; onEnd: () => void }) {
  const t = useStrings();
  const [tick, setTick] = useState(0);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 1600);
    return () => clearInterval(timer);
  }, []);
  const latest = job.stickers.at(-1);
  const finished = job.status === 'done';
  const done = job.stickers.length;
  const total = job.stickerCount;
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const fly = useSharedValue(0);

  // Gelen sticker'a kadar hızlı, sonraki gelene kadar ağır ağır ilerler.
  useEffect(() => {
    if (finished) return;
    const reached = (done / total) * ALMOST;
    const soon = ((done + 0.8) / total) * ALMOST;
    progress.set(withSequence(withTiming(Math.max(progress.get(), reached), { duration: 700, easing: EASE_OUT }), withTiming(Math.min(ALMOST, soon), { duration: 24000, easing: EASE_OUT })));
  }, [done, total, finished, progress]);

  useEffect(() => {
    if (!finished) return;
    fly.set(withDelay(120, withTiming(1, { duration: reduced ? 200 : 620, easing: EASE_IN_OUT }, (ended) => {
      if (ended) scheduleOnRN(onEnd);
    })));
  }, [finished, fly, onEnd, reduced]);

  useAnimatedReaction(() => Math.floor(progress.get() * TICKS), (now, before) => {
    if (before !== null && now > before) scheduleOnRN(haptic.select);
  });

  async function notify() {
    setAsking(true);
    try {
      const { granted } = await Notifications.requestPermissionsAsync();
      await notifyWhenDone(job.id);
      // İzin yeni verildiyse sunucu bu telefonu henüz tanımıyor.
      if (granted) registerDevice().catch((error) => console.warn('Bildirim kaydı olmadı', error));
      toast(granted ? t.aiWillNotify : t.aiWillWait);
      router.back();
    } catch {
      toast(t.actionFailed);
      setAsking(false);
    }
  }

  return (
    <Screen>
      <Glow color={styleColor(job.style)} opacity={0.4} y="40%" />
      <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />
      <View accessible accessibilityRole="progressbar" accessibilityLabel={t.aiDrawing} accessibilityValue={{ min: 0, max: total, now: done }} style={styles.stage}>
        {latest ? (
          <Animated.View key={latest.position} entering={FadeIn.duration(240)} exiting={FadeOut.duration(240)} style={styles.layer}>
            <Image source={{ uri: latest.url, cacheKey: `${job.id}-${latest.position}` }} accessibilityLabel={latest.caption} contentFit="contain" style={{ width: 230, height: 230 }} />
          </Animated.View>
        ) : (
          <Animated.View key={tick % MOODS.length} entering={FadeIn.duration(240)} exiting={FadeOut.duration(240)} style={styles.layer}>
            <Character id="avokado" face={MOODS[tick % MOODS.length]} size={230} />
          </Animated.View>
        )}
        <PeelDisc size={DISC} progress={progress} fly={fly} />
      </View>
      <View accessibilityLiveRegion="polite" style={{ marginBottom: 28 }}>
        <Title size={28} style={{ textAlign: 'center' }}>{job.title ? t.aiDrawingName(job.title) : t.aiDrawing}</Title>
        <Body style={{ textAlign: 'center', marginTop: 10 }}>{t.aiDrawingBody}</Body>
      </View>
      {job.notify ? <View style={{ height: 56 }} /> : <Button tone="secondary" icon="bell" label={t.aiNotify} disabled={asking} onPress={notify} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute' },
});
