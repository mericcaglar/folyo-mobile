import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withDelay, withTiming } from 'react-native-reanimated';

import { useLoop } from '@/shared/use-loop';

/** Bundan kısa süren yükleme hiç gösterilmez; göz kırpar gibi olmasın. */
const PATIENCE = 160;

/** Gelecek resmin yerinde yavaşça parlayıp sönen leke. `still`: resim gelmeyecek, kıpırdamadan durur. */
export function Waiting({ still, style }: { still?: boolean; style?: StyleProp<ViewStyle> }) {
  const calm = useReducedMotion() || still;
  const light = useLoop({ duration: 900, reverse: true, delay: PATIENCE, paused: calm });
  useEffect(() => {
    if (calm) light.set(withDelay(PATIENCE, withTiming(0.6, { duration: 200 })));
  }, [calm, light]);
  const glow = useAnimatedStyle(() => ({ opacity: light.get() * 0.14 }));
  return <Animated.View pointerEvents="none" style={[{ backgroundColor: '#FFFFFF' }, style, glow]} />;
}
