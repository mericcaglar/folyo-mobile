import { Unbounded_900Black } from '@expo-google-fonts/unbounded/900Black';
import { Canvas, Circle, Group, Image, LinearGradient, RadialGradient, Rect, Text, useFont, useImage, vec } from '@shopify/react-native-skia';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/shared/haptics';
import { EASE_IN_OUT } from '@/shared/motion';
import { colors, hologram } from '@/shared/theme';
import { useCurtain } from './curtain';

/** Anların başlangıcı, ms: sticker durur, ekranı kaplar, "folyo" yazar, sıyrılır. */
const FILL = 900;
const WORD = 1100;
const PEEL = 1600;
const END = 2450;
/** Kaplarken, dolunca, sıyrılırken tırtıklı, bitince. */
const BEATS: [number, () => void][] = [
  [FILL, haptic.tap], [WORD + 200, haptic.cut], ...Array.from({ length: 7 }, (_, i): [number, () => void] => [PEEL + 100 + i * 95, haptic.select]), [END - 30, haptic.tap],
];
/** app.json'daki `imageWidth` ile aynı; sistem ekranından geçiş belli olmasın. */
const STICKER = 160;
const SPLASH = require('../../../assets/images/splash.png');
const DIAGONAL = Math.PI / 4;

/** Açılışta bir kez oynar. Altında uygulama hazırdır; folyo sıyrılınca ortaya çıkar. */
export function Splash({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const image = useImage(SPLASH, () => {
    // Resim okunamazsa animasyon atlanır; uygulama perdenin arkasında kalmasın.
    SplashScreen.hide();
    onDone();
  });
  const font = useFont(Unbounded_900Black, 72);
  const time = useSharedValue(0);
  const veil = useSharedValue(1);
  const shown = image !== null;

  useEffect(() => () => useCurtain.setState({ closed: false }), []);

  useEffect(() => {
    if (!shown) return;
    SplashScreen.hide();
    if (still) {
      veil.set(withTiming(0, { duration: 220 }, () => scheduleOnRN(onDone)));
      return;
    }
    time.set(withTiming(END, { duration: END, easing: Easing.linear }, (finished) => {
      if (finished) scheduleOnRN(onDone);
    }));
    const timers = BEATS.map(([at, play]) => setTimeout(play, at));
    return () => timers.forEach(clearTimeout);
  }, [shown, still, onDone, time, veil]);

  const cx = width / 2;
  const cy = height / 2;
  const full = Math.hypot(cx, cy) + 4;
  const reach = (width + height) * Math.SQRT1_2;
  const flap = Math.min(150, reach * 0.2);

  const fill = useDerivedValue(() => EASE_IN_OUT.factory()(interpolate(time.get(), [FILL, WORD + 200], [0, 1], 'clamp')));
  const radius = useDerivedValue(() => STICKER * 0.36 + (full - STICKER * 0.36) * fill.get());
  const foil = useDerivedValue(() => interpolate(time.get(), [FILL, FILL + 120], [0, 1], 'clamp'));
  const word = useDerivedValue(() => interpolate(time.get(), [WORD, WORD + 300], [0, 1], 'clamp'));
  /** Sıyrılma çizgisi; 45 derece dönük eksende, sağ alttan sol üste. */
  const edge = useDerivedValue(() => {
    const peeled = EASE_IN_OUT.factory()(interpolate(time.get(), [PEEL, END], [0, 1], 'clamp'));
    return reach + flap - (reach + flap * 2.4) * peeled;
  });
  const kept = useDerivedValue(() => ({ x: -reach * 2, y: -reach * 2, width: reach * 2 + edge.get(), height: reach * 4 }));
  const flapX = useDerivedValue(() => edge.get() - flap);
  const flapStart = useDerivedValue(() => vec(edge.get(), 0));
  const flapEnd = useDerivedValue(() => vec(edge.get() - flap, 0));
  const shadowEnd = useDerivedValue(() => vec(edge.get() + 46, 0));
  const style = useAnimatedStyle(() => ({ opacity: veil.get() }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Canvas style={{ flex: 1 }}>
        <Group transform={[{ rotate: DIAGONAL }]}>
          <Group clip={kept}>
            <Group transform={[{ rotate: -DIAGONAL }]}>
              <Rect x={0} y={0} width={width} height={height} color={colors.background} />
              {image && <Image image={image} x={cx - STICKER / 2} y={cy - STICKER / 2} width={STICKER} height={STICKER} fit="contain" />}
              <Group opacity={foil}>
                <Circle cx={cx} cy={cy} r={radius}>
                  <LinearGradient start={vec(0, height * 0.1)} end={vec(width, height * 0.9)} colors={[...hologram, ...hologram]} />
                </Circle>
                <Circle cx={cx} cy={cy} r={radius}>
                  <RadialGradient c={vec(width * 0.25, height * 0.25)} r={full * 1.2} colors={['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)', 'rgba(40,20,80,0.16)']} positions={[0, 0.5, 1]} />
                </Circle>
              </Group>
              {font && <Text text="folyo" font={font} x={cx - font.getTextWidth('folyo') / 2} y={cy + 26} color={colors.background} opacity={word} />}
            </Group>
          </Group>
          <Rect x={edge} y={-reach * 2} width={46} height={reach * 4}>
            <LinearGradient start={flapStart} end={shadowEnd} colors={['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)']} />
          </Rect>
          <Rect x={flapX} y={-reach * 2} width={flap} height={reach * 4}>
            <LinearGradient start={flapStart} end={flapEnd} colors={['#8F8AA8', '#FFFFFF', '#DEDBEA', '#F3F1FA', '#D3CFE4']} positions={[0, 0.06, 0.2, 0.6, 1]} />
          </Rect>
        </Group>
      </Canvas>
    </Animated.View>
  );
}
