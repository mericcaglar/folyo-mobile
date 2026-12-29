import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { hologram } from '@/shared/theme';

/** Duran holo zemin: çerçeve, topuz, kart. */
export function Holo({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <LinearGradient colors={hologram} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>{children}</LinearGradient>;
}
