import * as Notifications from 'expo-notifications';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { registerDevice } from '@/features/people/use-push';
import { type FaceId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { EASE_OUT } from '@/shared/motion';
import { colors } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { type Job, notifyWhenDone } from './api';
import { styleColor } from './save';

const MOODS: FaceId[] = ['kizgin', 'saskin', 'uykulu', 'havali'];
const RING = 296;
const TURN = 1800;

function Ring() {
  const angle = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!reduced) angle.set(withRepeat(withTiming(360, { duration: TURN, easing: Easing.linear }), -1));
    return () => cancelAnimation(angle);
  }, [angle, reduced]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));
  const r = RING / 2 - 4;
  return (
    <Animated.View style={[styles.layer, spin]}>
      <Svg width={RING} height={RING}>
        <Defs>
          <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" /><Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Circle cx={RING / 2} cy={RING / 2} r={r} fill="none" stroke="url(#ring)" strokeWidth={5} strokeLinecap="round" strokeDasharray={`${r * 4.4} ${r * 2}`} />
      </Svg>
    </Animated.View>
  );
}

/** Çizim sürerken: önce karakter suratını değiştirir, sonra biten sticker'lar tek tek görünür. */
export function Waiting({ job }: { job: Job }) {
  const t = useStrings();
  const [tick, setTick] = useState(0);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 1600);
    return () => clearInterval(timer);
  }, []);
  const latest = job.stickers.at(-1);
  const share = Math.max(0.06, job.stickers.length / job.stickerCount);
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: `${(withTiming(share, { duration: 280, easing: EASE_OUT }) - 1) * 100}%` }] }));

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
      <View style={styles.stage}>
        <Ring />
        {latest ? (
          <Animated.View key={latest.position} entering={FadeIn.duration(240)} exiting={FadeOut.duration(240)} style={styles.layer}>
            <Image source={{ uri: latest.url, cacheKey: `${job.id}-${latest.position}` }} accessibilityLabel={latest.caption} contentFit="contain" style={{ width: 230, height: 230 }} />
          </Animated.View>
        ) : (
          <Animated.View key={tick % MOODS.length} entering={FadeIn.duration(240)} exiting={FadeOut.duration(240)} style={styles.layer}>
            <Character id="avokado" face={MOODS[tick % MOODS.length]} size={230} />
          </Animated.View>
        )}
      </View>
      <View accessibilityLiveRegion="polite">
        <Title size={28} style={{ textAlign: 'center' }}>{job.title ? t.aiDrawingName(job.title) : t.aiDrawing}</Title>
        <Body style={{ textAlign: 'center', marginTop: 10 }}>{t.aiDrawingBody}</Body>
      </View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: job.stickerCount, now: job.stickers.length }} style={styles.track}>
        <Animated.View style={[styles.fill, bar]} />
      </View>
      {job.notify ? <View style={{ height: 56 }} /> : <Button tone="secondary" icon="bell" label={t.aiNotify} disabled={asking} onPress={notify} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute' },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surface3, overflow: 'hidden', marginHorizontal: 40, marginTop: 22, marginBottom: 28 },
  fill: { flex: 1, borderRadius: 4, backgroundColor: colors.text },
});
