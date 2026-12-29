import { useId } from 'react';
import Animated, { type SharedValue, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { hologram } from '@/shared/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const R = 48;
/** Soyulma sağ alttan başlar. */
const CORNER = Math.PI / 4;

/** Kıvrım çizgisinin iki ucu ve hangi yayın büyük olduğu. */
function fold(progress: number) {
  'worklet';
  const d = R * (0.86 - 1.7 * progress);
  const a = Math.acos(Math.max(-1, Math.min(1, d / R)));
  const point = (angle: number) => `${50 + R * Math.cos(angle)} ${50 + R * Math.sin(angle)}`;
  return { from: point(CORNER + a), to: point(CORNER - a), large: d < 0 ? 1 : 0 };
}

/** Üstteki holo sticker: `progress` arttıkça (0-1) soyulur, `fly` ile uçup gider. */
export function PeelDisc({ size, progress, fly }: { size: number; progress: SharedValue<number>; fly: SharedValue<number> }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const face = useAnimatedProps(() => {
    const { from, to, large } = fold(progress.get());
    return { d: `M${from}A${R} ${R} 0 ${1 - large} 1 ${to}Z` };
  });
  const back = useAnimatedProps(() => {
    const { from, to, large } = fold(progress.get());
    return { d: `M${from}A${R} ${R} 0 ${large} 1 ${to}Z` };
  });
  const away = useAnimatedStyle(() => {
    const f = fly.get();
    return { opacity: 1 - f, transform: [{ translateX: -190 * f }, { translateY: -150 * f }, { rotate: `${-50 * f}deg` }, { scale: 1 - 0.3 * f }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, away]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="1">
            {hologram.map((color, i) => <Stop key={i} offset={i / (hologram.length - 1)} stopColor={color} />)}
          </LinearGradient>
          <LinearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" /><Stop offset="1" stopColor="#A9A4C8" />
          </LinearGradient>
        </Defs>
        <AnimatedPath animatedProps={face} fill={`url(#${id}h)`} />
        <AnimatedPath animatedProps={back} fill={`url(#${id}b)`} />
      </Svg>
    </Animated.View>
  );
}
