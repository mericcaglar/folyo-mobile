import { LinearGradient } from 'expo-linear-gradient';
import { Children, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { EASE_OUT } from '@/shared/motion';
import { gutter } from '@/shared/theme';

const IRON = ['#5B5B66', '#E9E9F2', '#9A9AA6', '#3B3B44', '#1B1B20'] as const;
const IRON_STOPS = [0, 0.24, 0.46, 0.82, 1] as const;
const MAX_SWAY = 6;

function Bar() {
  return (
    <>
      <LinearGradient colors={IRON} locations={IRON_STOPS} style={styles.bar} />
      <LinearGradient colors={['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)']} style={styles.barShade} />
    </>
  );
}

/** Kaydırma hızına göre asılı şeylerin açısı. Hız kesilince düzelir, öbür yana taşmaz. */
export function useSway(scroll: SharedValue<number>, strength = 0.32) {
  const still = useReducedMotion();
  const angle = useSharedValue(0);
  useAnimatedReaction(() => scroll.get(), (now, before) => {
    if (still || before === null || now === before) return;
    const push = Math.max(-MAX_SWAY, Math.min(MAX_SWAY, (now - before) * strength));
    angle.set(withSequence(withTiming(push, { duration: 110, easing: EASE_OUT }), withTiming(0, { duration: 620, easing: EASE_OUT })));
  });
  return angle;
}

/** Kancadan sarkan şey. `turn`: sıradaki yeri; komşular aynı açıyla sallanmasın. */
export function Hanging({ sway, turn = 0, children }: { sway: SharedValue<number>; turn?: number; children: ReactNode }) {
  const factor = [1, 0.72, 1.18, 0.86][turn % 4];
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${sway.get() * factor}deg` }] }));
  return (
    <View>
      <Animated.View style={[{ transformOrigin: '50% 8px' }, swing]}>{children}</Animated.View>
      <View pointerEvents="none" style={styles.hook}>
        <Svg width={20} height={34}>
          <Path d="M10 0V20a4.5 4.5 0 0 0 7 3.6" stroke="#8D8D98" strokeWidth={4.2} strokeLinecap="round" fill="none" />
          <Path d="M9.2 0V20" stroke="#F4F4FA" strokeWidth={1.3} strokeLinecap="round" />
        </Svg>
      </View>
    </View>
  );
}

/** Ekranı boydan boya geçen demir; altında yan yana iki poşet asılıdır. */
export function RailRow({ sway, width, children }: { sway: SharedValue<number>; /** Asılanların eni. */ width: number; children: ReactNode }) {
  const screen = useWindowDimensions().width;
  const items = Children.toArray(children);
  const side = (screen - width * 2 - 22) / 2;
  return (
    <View style={{ width: screen }}>
      <Bar />
      <View style={[styles.row, { paddingHorizontal: side }]}>
        {items.map((item, i) => <Hanging key={i} sway={sway} turn={i}>{item}</Hanging>)}
      </View>
    </View>
  );
}

/** Yana kayan raf. */
export function Shelf({ children, onEnd }: { children: ReactNode; onEnd?: () => void }) {
  const scroll = useSharedValue(0);
  const sway = useSway(scroll);
  const onScroll = useAnimatedScrollHandler((event) => scroll.set(event.contentOffset.x));
  return (
    <View style={{ marginHorizontal: -gutter }}>
      <Bar />
      <Animated.ScrollView
        horizontal showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16} onMomentumScrollEnd={onEnd}
        contentContainerStyle={styles.shelf}>
        {Children.toArray(children).map((item, i) => <Hanging key={i} sway={sway} turn={i}>{item}</Hanging>)}
      </Animated.ScrollView>
    </View>
  );
}

/** Listeyi ikişerli raflara böler. */
export const pairUp = <T,>(items: T[]) => items.flatMap((item, i) => (i % 2 ? [] : [items.slice(i, i + 2)]));

/** İki sütunlu raflar için poşet eni. */
export const useHangingWidth = () => Math.round((useWindowDimensions().width - 24 * 2 - 22) / 2);

const styles = StyleSheet.create({
  bar: { height: 11 },
  barShade: { position: 'absolute', left: 0, right: 0, top: 11, height: 12 },
  row: { flexDirection: 'row', gap: 22, paddingTop: 13, paddingBottom: 26 },
  shelf: { paddingTop: 13, paddingHorizontal: gutter, paddingBottom: 30, gap: 14 },
  hook: { position: 'absolute', top: -13, left: '50%', marginLeft: -10 },
});
