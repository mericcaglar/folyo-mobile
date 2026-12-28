import { View } from 'react-native';
import Svg, { Text as SvgText } from 'react-native-svg';

import { fonts } from '@/shared/theme';

/** Sticker altı yazı: beyaz dolgu, siyah kontur. */
export function Caption({ children, width, size }: { children: string; width: number; size: number }) {
  const fitted = Math.min(size, (width * 1.3) / Math.max(children.length, 1));
  const common = {
    x: width / 2, y: size * 1.1, textAnchor: 'middle' as const, fontFamily: fonts.display, fontSize: fitted, letterSpacing: fitted * -0.05,
  };
  return (
    <View accessible accessibilityLabel={children} style={{ transform: [{ rotate: '-4deg' }] }}>
      <Svg width={width} height={size * 1.6}>
        <SvgText {...common} fill="#0F0F11" stroke="#0F0F11" strokeWidth={fitted * 0.28} strokeLinejoin="round">{children}</SvgText>
        <SvgText {...common} fill="#FFFFFF">{children}</SvgText>
      </Svg>
    </View>
  );
}
