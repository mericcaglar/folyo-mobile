import { Image } from 'expo-image';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { interpolate, type SharedValue, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { haptic } from '@/shared/haptics';
import { gutter } from '@/shared/theme';

const SIZE = 250;
const STEP = SIZE + 14;
export type Shown = { id: string; uri: string; label?: string };

function Slide({ item, index, scroll }: { item: Shown; index: number; scroll: SharedValue<number> }) {
  // Yandakiler küçülüp geri çekilir.
  const style = useAnimatedStyle(() => {
    const away = Math.min(1, Math.abs(scroll.get() / STEP - index));
    return { opacity: interpolate(away, [0, 1], [1, 0.5]), transform: [{ scale: interpolate(away, [0, 1], [1, 0.82]) }] };
  });
  return (
    <Animated.View style={[{ width: STEP, alignItems: 'center' }, style]}>
      <Image source={{ uri: item.uri }} accessibilityLabel={item.label} contentFit="contain" transition={120} style={{ width: SIZE, height: SIZE }} />
    </Animated.View>
  );
}

/** Paketin sticker'ları yan yana; ortadaki seçilidir. */
export function StickerCarousel({ items, current, onChange }: { items: Shown[]; current: string; onChange: (id: string) => void }) {
  const side = (useWindowDimensions().width - STEP) / 2;
  const [start] = useState(() => Math.max(0, items.findIndex((s) => s.id === current)));
  const scroll = useSharedValue(start * STEP);
  const onScroll = useAnimatedScrollHandler((event) => scroll.set(event.contentOffset.x));
  return (
    <View style={{ height: 270, marginHorizontal: -gutter, justifyContent: 'center' }}>
      <Animated.FlatList
        horizontal data={items} keyExtractor={(item: Shown) => item.id} initialScrollIndex={start} showsHorizontalScrollIndicator={false}
        getItemLayout={(_: unknown, index: number) => ({ length: STEP, offset: STEP * index, index })}
        snapToInterval={STEP} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: side, alignItems: 'center' }}
        onScroll={onScroll} scrollEventThrottle={16}
        onMomentumScrollEnd={(event) => {
          const next = items[Math.round(event.nativeEvent.contentOffset.x / STEP)];
          if (!next || next.id === current) return;
          haptic.select();
          onChange(next.id);
        }}
        renderItem={({ item, index }: { item: Shown; index: number }) => <Slide item={item} index={index} scroll={scroll} />}
      />
    </View>
  );
}
