import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { Keyframe, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Character } from '@/shared/ui/character';
import { Logo } from '@/shared/ui/logo';
import { Screen } from '@/shared/ui/screen';
import { Button, text } from '@/shared/ui/primitives';
import type { CharacterId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { EASE_OUT } from '@/shared/motion';
import { colors } from '@/shared/theme';

type Item = { x: number; y: number; size: number; turn: number; photo?: number; character?: CharacterId };

/** Konumlar 390 x 844 tasarımdan; y, ekranın altından ölçülür. */
const PILE: Item[] = [
  { x: -24, y: 270, size: 140, turn: -14, character: 'ayi' },
  { x: 84, y: 256, size: 138, turn: 6, photo: require('@/assets/foto/burger.webp') },
  { x: 206, y: 304, size: 178, turn: 4, photo: require('@/assets/foto/kameraman.webp') },
  { x: -26, y: 412, size: 178, turn: -4, photo: require('@/assets/foto/kopek.webp') },
  { x: 222, y: 468, size: 196, turn: 6, photo: require('@/assets/foto/gulen.webp') },
  { x: 98, y: 426, size: 206, turn: -3, photo: require('@/assets/foto/pug.webp') },
  { x: 8, y: 522, size: 128, turn: -10, character: 'kedi' },
  { x: 132, y: 516, size: 112, turn: 8, photo: require('@/assets/foto/kahve.webp') },
  { x: 238, y: 554, size: 108, turn: 10, character: 'hayalet' },
];
const GAP = 45;

/** Sticker'lar yerlerine yumuşakça iner ve durur. */
const settle = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: -56 }, { scale: 0.96 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: EASE_OUT },
});

export function WelcomeScreen() {
  const t = useStrings();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const k = Math.min(width / 390, height / 844);

  return (
    <Screen style={{ overflow: 'hidden' }}>
      <View style={{ alignItems: 'center', marginTop: 24 * k, gap: 6 }}>
        <Logo size={70 * k} />
        <Text style={{ color: colors.text, fontSize: 19, lineHeight: 25, fontWeight: '600', textAlign: 'center' }}>{t.welcomeLine}</Text>
      </View>
      {PILE.map((item, i) => (
        <Animated.View
          key={i}
          pointerEvents="none"
          entering={still ? undefined : settle.duration(520).delay(i * GAP)}
          style={{ position: 'absolute', left: width / 2 + (item.x - 195) * k, bottom: (item.y - item.size) * k + insets.bottom }}>
          <View style={{ transform: [{ rotate: `${item.turn}deg` }] }}>
            {item.character
              ? <Character id={item.character} face="gulen" size={item.size * k} />
              : <Image source={item.photo} contentFit="contain" style={{ width: item.size * k, height: item.size * k }} />}
          </View>
        </Animated.View>
      ))}
      <View style={{ marginTop: 'auto', gap: 10 }}>
        <Button label={t.start} onPress={() => router.push('/onboarding/interests')} />
        <Text style={[text.small, { textAlign: 'center' }]}>{t.noAccount}</Text>
      </View>
    </Screen>
  );
}
