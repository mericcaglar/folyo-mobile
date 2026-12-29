import { Image } from 'expo-image';
import { useEffect } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { FOILS } from '@/shared/foils';
import { BAG_RATIO } from '@/shared/ui/foil-bag';
import { Waiting } from '@/shared/ui/waiting';

/** İçi henüz gelmemiş paket: soluk gümüş poşet yavaşça parlayıp söner. */
export function BlankBag({ width, style }: { width: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const breath = useSharedValue(0);
  useEffect(() => {
    if (!still) breath.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [still, breath]);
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
