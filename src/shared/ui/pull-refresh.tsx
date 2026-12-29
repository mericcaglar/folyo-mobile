import { Canvas, Circle, Group, LinearGradient, vec } from '@shopify/react-native-skia';
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useNativeGesture, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  type AnimatedRef, type SharedValue, interpolate, scrollTo, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { CharacterId, FaceId } from '@/shared/characters';
import { haptic } from '@/shared/haptics';
import { EASE_OUT } from '@/shared/motion';
import { hologram } from '@/shared/theme';
import { Character } from './character';
import { buzzLost } from './connection-lost';

const CROWD: CharacterId[] = ['kedi', 'panda', 'tilki', 'donut', 'hayalet', 'dunya'];
const PLAY: FaceId[] = ['dil', 'goz', 'kahkaha', 'havali'];
const FACE_TIME = 380;
const SIZE = 92;
const R = SIZE / 2;
const HELD = 108;
const MAX = 150;
const DIAGONAL = Math.PI / 4;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** 0: folyo yapışık, 1: koptu. */
const peelAt = (pull: number) => {
  'worklet';
  return Math.min(1, Math.max(0, (pull - 22) / 74));
};

type ListProps = {
  // Liste türü ekrana göre değişir.
  ref: AnimatedRef<any>;
  onScroll: ReturnType<typeof useAnimatedScrollHandler>; scrollEventThrottle: number; bounces: boolean; overScrollMode: 'never';
};

/** Çektikçe folyo soyulur, altındaki karakter uyanır; kopunca bırakınca yeniler. `children` bir Animated listesi çizer. */
export function PullRefresh({ top = 0, scroll: outside, onRefresh, children, pinned }: {
  top?: number;
  /** Kaydırma yeri başka yerde de lazımsa buraya da yazılır. */
  scroll?: SharedValue<number>;
  /** Hata verirse yenilenmedi sayılır. Döndürdüğü işlev, yenilik yerine otururken çağrılır. */
  onRefresh: () => Promise<unknown>; children: (list: ListProps) => ReactNode;
  /** Listenin üstünde duran, çekince onunla inen parça. */
  pinned?: ReactNode;
}) {
  const still = useReducedMotion();
  const [turn, setTurn] = useState(0);
  const [face, setFace] = useState<FaceId>('uykulu');
  const [busy, setBusy] = useState(false);
  const list = useAnimatedRef<Animated.ScrollView>();
  const offset = useSharedValue(0);
  const origin = useSharedValue(0);
  const pull = useSharedValue(0);
  const torn = useSharedValue(0);
  const away = useSharedValue(0);
  const arriving = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler((event) => {
    offset.set(event.contentOffset.y);
    outside?.set(event.contentOffset.y);
  });

  async function refresh() {
    setBusy(true);
    haptic.tap();
    let i = 0;
    setFace(PLAY[0]);
    const timer = setInterval(() => setFace(PLAY[++i % PLAY.length]), FACE_TIME);
    // Hata olursa liste kendi hata ekranını gösterir; burada yalnız hareket biter.
    const [result] = await Promise.all([onRefresh().then((landed) => ({ landed }), () => null), pause(FACE_TIME * PLAY.length)]);
    clearInterval(timer);
    setFace(result ? 'asik' : 'aglayan');
    await pause(330);
    if (result) haptic.success();
    else buzzLost();
    if (typeof result?.landed === 'function') result.landed();
    if (result && !still) {
      arriving.set(1);
      arriving.set(withTiming(0, { duration: 280, easing: EASE_OUT }));
    }
    pull.set(withTiming(0, { duration: still ? 0 : 280, easing: EASE_OUT }, () => {
      torn.set(0);
      away.set(0);
    }));
    await pause(300);
    setTurn((n) => n + 1);
    setFace('uykulu');
    setBusy(false);
  }

  // Liste parmağı tek başına kapmasın: ikisi birlikte çalışır, tepedeyken çekme folyoya gider.
  const scroll = useNativeGesture({});
  const pan = usePanGesture({
    enabled: !busy,
    activeOffsetY: 8,
    failOffsetX: [-20, 20],
    simultaneousWith: scroll,
    onBegin: () => {
      'worklet';
      origin.set(0);
    },
    onUpdate: (event) => {
      'worklet';
      if (offset.get() > 0 && pull.get() === 0) {
        origin.set(event.translationY);
        return;
      }
      const distance = event.translationY - origin.get();
      pull.set(distance > 0 ? MAX * (1 - Math.exp(-distance / 170)) : 0);
      if (offset.get() > 0) scrollTo(list, 0, 0, false);
    },
    onFinalize: () => {
      'worklet';
      if (pull.get() === 0) return;
      if (torn.get()) {
        pull.set(withTiming(HELD, { duration: 220, easing: EASE_OUT }));
        scheduleOnRN(refresh);
      } else pull.set(withTiming(0, { duration: 240, easing: EASE_OUT }));
    },
  });

  // Titreşim ve yüz yalnız eşik geçilince değişir, her karede değil.
  useAnimatedReaction(
    () => Math.floor(peelAt(pull.get()) * 6),
    (step, before) => {
      if (busy || before === null || step === before) return;
      const peel = peelAt(pull.get());
      if (peel >= 1 && !torn.get()) {
        torn.set(1);
        away.set(withTiming(1, { duration: still ? 0 : 280, easing: EASE_OUT }));
        scheduleOnRN(haptic.cut);
        scheduleOnRN(setFace, 'gulen');
        return;
      }
      if (peel < 0.84 && torn.get()) {
        torn.set(0);
        away.set(withTiming(0, { duration: still ? 0 : 160, easing: EASE_OUT }));
      }
      if (torn.get()) return;
      if (step > before) scheduleOnRN(haptic.select);
      scheduleOnRN(setFace, step < 3 ? 'uykulu' : 'saskin');
    },
  );

  const content = useAnimatedStyle(() => ({
    opacity: interpolate(arriving.get(), [0, 1], [1, 0.35]), transform: [{ translateY: pull.get() - arriving.get() * 22 }],
  }));
  const badge = useAnimatedStyle(() => ({
    opacity: pull.get() > 1 ? 1 : 0, transform: [{ translateY: (pull.get() - SIZE) / 2 }, { scale: Math.min(1, pull.get() / HELD) }],
  }));
  const cover = useAnimatedStyle(() => ({
    opacity: 1 - away.get(), transform: [{ translateX: away.get() * -74 }, { translateY: away.get() * -46 }, { rotate: `${away.get() * -58}deg` }, { scale: 1 - away.get() * 0.3 }],
  }));

  return (
    <View style={{ flex: 1 }}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ flex: 1 }, content]}>
          <GestureDetector gesture={scroll}>
            {children({ ref: list, onScroll, scrollEventThrottle: 16, bounces: false, overScrollMode: 'never' })}
          </GestureDetector>
          {pinned}
        </Animated.View>
      </GestureDetector>
      <Animated.View pointerEvents="none" style={[styles.badge, { top }, badge]}>
        <Character id={CROWD[turn % CROWD.length]} face={face} size={SIZE} />
        <Animated.View style={[StyleSheet.absoluteFill, cover]}><Foil pull={pull} /></Animated.View>
      </Animated.View>
    </View>
  );
}

/** Yuvarlak folyo. Eksen 45 derece dönük; soyulan parça çizginin öbür yanına yansır. */
function Foil({ pull }: { pull: { get: () => number } }) {
  const line = useDerivedValue(() => R * (0.74 - 1.02 * peelAt(pull.get())));
  const kept = useDerivedValue(() => ({ x: -SIZE, y: -SIZE, width: SIZE + line.get(), height: SIZE * 2 }));
  const mirrored = useDerivedValue(() => line.get() * 2);
  const from = useDerivedValue(() => vec(line.get() * 2 - R, 0));
  const to = useDerivedValue(() => vec(line.get(), 0));
  return (
    <Canvas style={{ flex: 1 }}>
      <Group transform={[{ translateX: R }, { translateY: R }, { rotate: DIAGONAL }]}>
        <Group clip={kept}>
          <Circle cx={0} cy={0} r={R}>
            <LinearGradient start={vec(-R, 0)} end={vec(R, 0)} colors={[...hologram]} />
          </Circle>
          <Circle cx={mirrored} cy={0} r={R}>
            <LinearGradient start={from} end={to} colors={['#FFFFFF', '#A9A4C8']} />
          </Circle>
        </Group>
      </Group>
    </Canvas>
  );
}

const styles = StyleSheet.create({ badge: { position: 'absolute', alignSelf: 'center', width: SIZE, height: SIZE } });
