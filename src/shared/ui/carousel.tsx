import { type ReactElement, useEffect, useState } from 'react';
import Animated, { interpolate, type SharedValue, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { haptic } from '@/shared/haptics';

function Slide({ index, step, scroll, children }: { index: number; step: number; scroll: SharedValue<number>; children: ReactElement }) {
  // Yandakiler küçülüp geri çekilir.
  const style = useAnimatedStyle(() => {
    const away = Math.min(1, Math.abs(scroll.get() / step - index));
    return { opacity: interpolate(away, [0, 1], [1, 0.5]), transform: [{ scale: interpolate(away, [0, 1], [1, 0.9]) }] };
  });
  return <Animated.View style={[{ width: step, alignItems: 'center' }, style]}>{children}</Animated.View>;
}

/** Yan yana duran, ortadakine oturan sıra. `index` dışarıdan değişince oraya kayar. */
export function Carousel<T>({ items, keyOf, index, step, width, disabled, onChange, render }: {
  items: readonly T[]; keyOf: (item: T) => string; index: number;
  /** Bir öğenin boşluğuyla birlikte eni. */
  step: number;
  /** Sıranın görünen eni. */
  width: number; disabled?: boolean; onChange: (index: number) => void; render: (item: T, index: number) => ReactElement;
}) {
  const still = useReducedMotion();
  const list = useAnimatedRef<Animated.FlatList<T>>();
  const [start] = useState(Math.max(0, index));
  const scroll = useSharedValue(start * step);
  const onScroll = useAnimatedScrollHandler((event) => scroll.set(event.contentOffset.x));
  useEffect(() => {
    if (index >= 0 && Math.abs(scroll.get() - index * step) > 1) list.current?.scrollToOffset({ offset: index * step, animated: !still });
  }, [index, step, still, list, scroll]);
  return (
    <Animated.FlatList
      ref={list} horizontal data={items as T[]} keyExtractor={keyOf} initialScrollIndex={start} showsHorizontalScrollIndicator={false} scrollEnabled={!disabled}
      getItemLayout={(_: unknown, i: number) => ({ length: step, offset: step * i, index: i })}
      snapToInterval={step} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: (width - step) / 2, alignItems: 'center' }}
      onScroll={onScroll} scrollEventThrottle={16} windowSize={5} style={{ width, flexGrow: 0 }}
      onMomentumScrollEnd={(event) => {
        const next = Math.min(items.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / step)));
        if (next === index) return;
        haptic.select();
        onChange(next);
      }}
      renderItem={({ item, index: i }: { item: T; index: number }) => <Slide index={i} step={step} scroll={scroll}>{render(item, i)}</Slide>}
    />
  );
}
