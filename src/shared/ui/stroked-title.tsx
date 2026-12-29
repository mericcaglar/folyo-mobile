import { View } from 'react-native';
import Svg, { Text as SvgText } from 'react-native-svg';

import { fonts } from '@/shared/theme';
import { titleLines } from '@/shared/title-lines';

/** Tombul yazının harf başına ortalama eni, punto cinsinden. */
const LETTER = 0.78;

/** Poşetin üstündeki ad: beyaz, koyu konturlu, en çok iki satır. Sığmazsa küçülür. */
export function StrokedTitle({ children, width, size, stroke = '#0F0F11', strokeWidth = 0.27 }: {
  children: string; width: number; size: number; stroke?: string; strokeWidth?: number;
}) {
  const lines = titleLines(children);
  const longest = Math.max(1, ...lines.map((line) => line.length));
  const fitted = Math.min(size, width / (longest * LETTER + strokeWidth));
  const step = fitted * 1.02;
  const edge = fitted * strokeWidth;
  const height = step * (lines.length - 1) + fitted * 1.12 + edge;
  const common = { x: width / 2, textAnchor: 'middle' as const, fontFamily: fonts.display, fontSize: fitted, letterSpacing: fitted * -0.05 };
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
