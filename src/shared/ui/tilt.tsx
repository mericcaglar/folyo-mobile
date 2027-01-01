import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, type StyleProp, View, type ViewStyle } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing, interpolate, SensorType, type SharedValue, useAnimatedReaction, useAnimatedSensor, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';

import { EASE_OUT } from '@/shared/motion';
import { useLoop } from '@/shared/use-loop';

/** -1 ile 1 arası; x sağa, y aşağı bakış. */
export type Tilt = { x: SharedValue<number>; y: SharedValue<number> };

const clamp = (v: number) => {
  'worklet';
  return Math.max(-1, Math.min(1, v));
};
/** Telefon elde bu kadar yatık tutulur; eğim buradan sayılır. */
const HELD = 0.62;

/** Yerçekimini okur. Ekran arkada kalınca sökülür, algılayıcı kapanır. */
function Gravity({ x, y }: Tilt) {
  const { sensor } = useAnimatedSensor(SensorType.GRAVITY, { interval: 33 });
  useAnimatedReaction(() => sensor.get(), (g) => {
    if (g.x === 0 && g.y === 0 && g.z === 0) return;
    x.set(withTiming(clamp((g.x / 9.81) * 1.8), { duration: 160, easing: Easing.linear }));
    y.set(withTiming(clamp((-g.y / 9.81 - HELD) * 1.8), { duration: 160, easing: Easing.linear }));
  });
  return null;
}

/**
 * Elde tutulan şeyin eğimi: telefonu yatırınca ya da parmakla üstünde gezinince döner.
 * `sensor` ekranda bir yere konur; `pan` GestureDetector'a verilir. `paused`: görünmüyor, boşuna dönmesin.
 */
export function useTilt(width: number, height: number, paused = false) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const phoneX = useSharedValue(0);
  const phoneY = useSharedValue(0);
  const touchX = useSharedValue(0);
  const touchY = useSharedValue(0);
  const idle = useLoop({ duration: 3400, reverse: true, paused });
  const x = useDerivedValue(() => (still ? 0 : clamp(phoneX.get() + touchX.get() + (idle.get() - 0.5) * 0.4)));
  const y = useDerivedValue(() => (still ? 0 : clamp(phoneY.get() + touchY.get() + (0.5 - idle.get()) * 0.26)));
  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      'worklet';
      touchX.set(clamp((event.x / width - 0.5) * 2));
      touchY.set(clamp((event.y / height - 0.5) * 2));
    },
    onFinalize: () => {
      'worklet';
      touchX.set(withTiming(0, { duration: 420, easing: EASE_OUT }));
      touchY.set(withTiming(0, { duration: 420, easing: EASE_OUT }));
    },
  });
  return { x, y, pan, sensor: focused && !still && !paused ? <Gravity x={phoneX} y={phoneY} /> : null };
}

const LIGHT = ['rgba(255,255,255,0)', 'rgba(159,232,255,0.95)', '#FFFFFF', 'rgba(255,190,240,0.95)', 'rgba(255,226,184,0.75)', 'rgba(255,255,255,0)'] as const;
const LIGHT_STOPS = [0.34, 0.42, 0.49, 0.56, 0.61, 0.68] as const;

/**
 * Android'de karışım kipi her karede poşeti ayrı bir katmana çizdirir; orada ışık düz ve daha soluk bindirilir.
 */
const BLENDS = Platform.OS === 'ios';
const PLAIN_LIGHT = 0.4;

/** Eğdikçe yüzeyden geçen renkli ışık. Üst öğenin sınırını doldurur, taşanı keser. */
export function Shine({ x, opacity = 0.7, style }: { x: SharedValue<number>; opacity?: number; style?: StyleProp<ViewStyle> }) {
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: `${interpolate(x.get(), [-1, 1], [-22, 22])}%` }] }));
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, BLENDS ? { mixBlendMode: 'soft-light', opacity } : { opacity: opacity * PLAIN_LIGHT }, style]}>
      <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: '-100%', width: '300%' }, move]}>
        <LinearGradient colors={LIGHT} locations={LIGHT_STOPS} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

/** Çocuklarını eğime göre döndürür. */
export function Tilting({ x, y, children, style }: Tilt & { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const turn = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateX: `${-y.get() * 12}deg` }, { rotateY: `${x.get() * 17}deg` }] }));
  return <Animated.View style={[style, turn]}>{children}</Animated.View>;
}

/** Yüzeyin biraz önünde duran şey; eğince yüzeyden ayrı kayar. */
export function Raised({ x, y, children }: Tilt & { children: ReactNode }) {
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * 8 }, { translateY: y.get() * 7 }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, slide]}>{children}</Animated.View>;
}
