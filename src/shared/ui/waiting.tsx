import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

/** Bundan kısa süren yükleme hiç gösterilmez; göz kırpar gibi olmasın. */
const PATIENCE = 160;

/** Gelecek resmin yerinde yavaşça parlayıp sönen leke. `still`: resim gelmeyecek, kıpırdamadan durur. */
export function Waiting({ still, style }: { still?: boolean; style?: StyleProp<ViewStyle> }) {
  const calm = useReducedMotion() || still;
  const light = useSharedValue(0);
  useEffect(() => {
    light.set(withDelay(PATIENCE, calm
      ? withTiming(0.6, { duration: 200 })
      : withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true)));
  }, [calm, light]);
  const glow = useAnimatedStyle(() => ({ opacity: light.get() * 0.14 }));
  return <Animated.View pointerEvents="none" style={[{ backgroundColor: '#FFFFFF' }, style, glow]} />;
}
