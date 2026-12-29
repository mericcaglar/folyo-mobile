import { View } from 'react-native';
import Svg, { Text as SvgText } from 'react-native-svg';

import { fonts } from '@/shared/theme';
import { fitTitle } from '@/shared/title-lines';

const SPACING = -0.05;

/** Poşetin üstündeki ad: beyaz, koyu konturlu, en çok iki satır. Sığmazsa küçülür, çok uzunsa kesilir. */
export function StrokedTitle({ children, width, size, stroke = '#0F0F11', strokeWidth = 0.27 }: {
  children: string; width: number; size: number; stroke?: string; strokeWidth?: number;
}) {
  // Kontur harflerin dışına taşar; payı enden düşülür.
  const { lines, size: fitted } = fitTitle(children, { width: width - size * strokeWidth, size, spacing: SPACING });
  const step = fitted * 1.02;
  const edge = fitted * strokeWidth;
  const height = step * (lines.length - 1) + fitted * 1.12 + edge;
  const common = { x: width / 2, textAnchor: 'middle' as const, fontFamily: fonts.display, fontSize: fitted, letterSpacing: fitted * SPACING };
  return (
    <View pointerEvents="none" accessible={false}>
      <Svg width={width} height={height}>
        {/* Önce bütün konturlar: alt satırın konturu üsttekinin üstüne binmesin. */}
        {lines.map((line, i) => <SvgText key={`s${i}`} {...common} y={fitted * 0.86 + edge / 2 + i * step} fill={stroke} stroke={stroke} strokeWidth={edge} strokeLinejoin="round">{line}</SvgText>)}
        {lines.map((line, i) => <SvgText key={`f${i}`} {...common} y={fitted * 0.86 + edge / 2 + i * step} fill="#FFFFFF">{line}</SvgText>)}
      </Svg>
    </View>
  );
}
