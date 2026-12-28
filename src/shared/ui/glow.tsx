import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

/** Ekranın arkasındaki yumuşak renk. */
export function Glow({ color, opacity = 0.4, y = '22%', width = '100%' }: {
  color: string; opacity?: number; y?: string;
  /** Yatay yarıçap. Ekrandan dar bir kutuda '50%' verilir, yoksa ışık kenarda düz kesilir. */
  width?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx="50%" cy={y} rx={width} ry="48%">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
