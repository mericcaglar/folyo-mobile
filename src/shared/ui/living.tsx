import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { interpolate, Keyframe, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { EASE_OUT } from '@/shared/motion';
import { useLoop } from '@/shared/use-loop';

/** 0 ile 1 arasında hiç durmadan gidip gelir. */
const useBreath = (duration: number, delay = 0) => useLoop({ duration, delay, reverse: true });

/** Yerinde yavaşça süzülür. */
export function Floating({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const breath = useBreath(2000, delay);
  const float = useAnimatedStyle(() => ({ transform: [{ translateY: breath.get() * -9 }, { rotate: `${breath.get() * 2}deg` }] }));
  return <Animated.View style={[style, float]}>{children}</Animated.View>;
}

/** Üst ucundan asılı gibi iki yana sallanır; zil ve çalan telefon için. */
export function Swinging({ children, angle = 10, duration = 450, style }: { children: ReactNode; angle?: number; duration?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const breath = useBreath(duration);
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: still ? '0deg' : `${interpolate(breath.get(), [0, 1], [-angle, angle])}deg` }] }));
  return <Animated.View style={[{ transformOrigin: '50% 8%' }, style, swing]}>{children}</Animated.View>;
}

/** Dışarı doğru açılıp sönen halka. */
export function Ripple({ size, color, delay = 0 }: { size: number; color: string; delay?: number }) {
  const still = useReducedMotion();
  const wave = useLoop({ duration: 1800, easing: EASE_OUT, delay });
  const style = useAnimatedStyle(() => ({ opacity: interpolate(wave.get(), [0, 0.2, 1], [still ? 0.25 : 0, 0.5, 0]), transform: [{ scale: still ? 1 : 0.7 + wave.get() * 0.8 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: color }, style]} />;
}

const change = new Keyframe({
  0: { opacity: 0.4, transform: [{ scale: 0.86 }, { rotate: '-5deg' }] },
  100: { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }], easing: EASE_OUT },
}).duration(240);

/** Yüz ya da karakter değişince yenisi yerine oturur. `on` değişince oynar. */
export function Swap({ on, children, style }: { on: string | number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  return <Animated.View key={on} entering={still ? undefined : change} style={style}>{children}</Animated.View>;
}

const FOIL = ['#B8F3E6', '#CFE3FF', '#F6D3F2', '#FFE9C7', '#C9F7D2', '#C6DCFF'] as const;
const STOPS = [0, 0.22, 0.44, 0.62, 0.8, 1] as const;
const WIDE = 2.2;

/** Işıkta oynayan folyo zemini. Üst öğede `overflow: 'hidden'` olmalı. */
export function FoilFill({ duration = 7000 }: { duration?: number }) {
  const breath = useBreath(duration);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: `${breath.get() * -100 * (1 - 1 / WIDE)}%` }] }));
  // Yüzde en, üst öğenin iç boşluğu düşülerek hesaplanır; dıştaki kutu boşluksuzdur, sağ kenar açık kalmaz.
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.foil, slide]}>
        <LinearGradient colors={FOIL} locations={STOPS} start={{ x: 0, y: 0.2 }} end={{ x: 1, y: 0.8 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({ foil: { position: 'absolute', left: 0, top: 0, bottom: 0, width: `${WIDE * 100}%` } });
