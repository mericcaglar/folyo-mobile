import { type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { haptic } from '@/shared/haptics';
import { PRESS } from '@/shared/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  feedback?: keyof typeof haptic;
};

export function Touch({ style, feedback = 'tap', onPress, onPressIn, onPressOut, ...rest }: Props) {
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.get() * 0.03 }],
  }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      style={[style, animated]}
      onPressIn={(event) => {
        pressed.set(withTiming(1, PRESS));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.set(withTiming(0, PRESS));
        onPressOut?.(event);
      }}
      onPress={(event) => {
        haptic[feedback]();
        onPress?.(event);
      }}
    />
  );
}
