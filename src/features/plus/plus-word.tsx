import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text } from 'react-native-svg';

import { fonts, hologram } from '@/shared/theme';

/** Folyo renginde "folyo+". */
export function PlusWord({ size }: { size: number }) {
  const width = size * 4.3;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="folyo+">
      <Svg width={width} height={size * 1.25}>
        <Defs>
          <LinearGradient id="plus-word" x1="0" y1="0" x2={width} y2={size * 0.5} gradientUnits="userSpaceOnUse">
            {hologram.map((color, i) => <Stop key={color} offset={i / (hologram.length - 1)} stopColor={color} />)}
          </LinearGradient>
        </Defs>
        <Text x={0} y={size * 0.95} fill="url(#plus-word)" fontFamily={fonts.display} fontSize={size} letterSpacing={size * -0.075}>folyo+</Text>
      </Svg>
    </View>
  );
}
