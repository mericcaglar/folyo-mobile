import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, type SharedValue, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, gutter } from '@/shared/theme';

export function useScrollHeader() {
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scroll.set(event.contentOffset.y));
  return { scroll, onScroll };
}

/** Üstte sabit duran çubuk. Sayfadaki büyük başlık kayıp gidince adı ortada belirir. */
export function ScrollHeader({ scroll, title, left, right, always = false }: {
  scroll: SharedValue<number>; title: string; left?: ReactNode; right?: ReactNode;
  /** Başlık baştan görünür; sayfada büyük başlık yoksa. */
  always?: boolean;
}) {
  const { top } = useSafeAreaInsets();
  const line = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [0, 40], [0, 1], 'clamp') }));
  const name = useAnimatedStyle(() => {
    const shown = always ? 1 : interpolate(scroll.get(), [28, 56], [0, 1], 'clamp');
    return { opacity: shown, transform: [{ translateY: (1 - shown) * 8 }] };
  });
  return (
    <View style={{ paddingTop: top + 6, zIndex: 2, backgroundColor: colors.background }}>
      <View style={styles.bar}>
        <View style={styles.side}>{left}</View>
        <Animated.Text accessibilityElementsHidden={!always} importantForAccessibility={always ? 'auto' : 'no'} numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.title, name]}>{title}</Animated.Text>
        <View style={[styles.side, { justifyContent: 'flex-end' }]}>{right}</View>
      </View>
      <Animated.View pointerEvents="none" style={[styles.line, line]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 54, paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', gap: 10 },
  side: { minWidth: 46, flexDirection: 'row', gap: 8 },
  title: { flex: 1, textAlign: 'center', color: colors.text, fontSize: 17, fontWeight: '700' },
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.surface3 },
});
