import { type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptic } from '@/shared/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING = { damping: 22, stiffness: 420, mass: 0.6 };

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Karakterli dokunuşlar daha çok ezilir ve hafif döner. */
  hop?: boolean;
  feedback?: keyof typeof haptic;
};

export function Touch({ style, hop, feedback = 'tap', onPress, onPressIn, onPressOut, ...rest }: Props) {
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    transform: [
      { scale: 1 - pressed.get() * (hop ? 0.12 : 0.05) },
      { rotate: `${hop ? pressed.get() * -4 : 0}deg` },
    ],
  }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      style={[style, animated]}
      onPressIn={(event) => {
        pressed.set(withSpring(1, SPRING));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.set(withSpring(0, SPRING));
        onPressOut?.(event);
      }}
      onPress={(event) => {
        haptic[feedback]();
        onPress?.(event);
      }}
    />
  );
}
