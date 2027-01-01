import { Image } from 'expo-image';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { FOILS } from '@/shared/foils';
import { BAG_RATIO } from '@/shared/ui/foil-bag';
import { Waiting } from '@/shared/ui/waiting';
import { useLoop } from '@/shared/use-loop';

/** İçi henüz gelmemiş paket: soluk gümüş poşet yavaşça parlayıp söner. */
export function BlankBag({ width, style }: { width: number; style?: StyleProp<ViewStyle> }) {
  const breath = useLoop({ duration: 1100, reverse: true });
  const light = useAnimatedStyle(() => ({ opacity: 0.2 + breath.get() * 0.2 }));
  return (
    <Animated.View style={[{ width, height: Math.round(width * BAG_RATIO) }, style, light]}>
      <Image source={FOILS.gumus.whole} contentFit="fill" style={{ flex: 1 }} />
    </Animated.View>
  );
}

/** İki sütunlu liste gelene kadar yerini tutar. `singles`: poşet değil tek sticker'lar gelecek. */
export function BlankGrid({ width, gap = 12, singles }: { width: number; gap?: number; singles?: boolean }) {
  return (
    <View accessible accessibilityRole="progressbar" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: gap, rowGap: 16 }}>
      {[0, 1, 2, 3].map((i) => singles
        ? <Waiting key={i} style={{ width, height: width, borderRadius: 26 }} />
        : <BlankBag key={i} width={width} />)}
    </View>
  );
}
