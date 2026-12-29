import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { colors, fonts, hologram } from '@/shared/theme';

export function Logo({ size = 28, color }: { size?: number; /** Holo zeminde tek renk çizilir. */ color?: string }) {
  const o = size * 0.66;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Folyo" style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: size, lineHeight: size * 1.3, letterSpacing: size * -0.075, color: color ?? colors.text }}>
        foly
      </Text>
      <Svg width={o} height={o} viewBox="0 0 100 100" style={{ marginBottom: size * 0.29, marginLeft: size * 0.05 }}>
        <Defs>
          <LinearGradient id="h" x1="0" y1="0" x2="1" y2="0.5">
            {hologram.map((c, i) => <Stop key={c} offset={i / (hologram.length - 1)} stopColor={c} />)}
          </LinearGradient>
          <LinearGradient id="p" x1="0.3" y1="0.3" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#A9A4C8" />
          </LinearGradient>
        </Defs>
        <Path fillRule="evenodd" fill={color ?? 'url(#h)'} d="M49.38 98A48 48 0 1 1 98 49.38ZM34 50a16 16 0 1 0 32 0a16 16 0 1 0 -32 0Z" />
        <Path fill={color ?? 'url(#p)'} fillOpacity={color ? 0.45 : 1} d="M49.38 98A48 48 0 0 1 98 49.38Z" />
      </Svg>
    </View>
  );
}
