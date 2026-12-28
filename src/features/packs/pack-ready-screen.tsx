import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Keyframe, useReducedMotion } from 'react-native-reanimated';

import { useSignInPrompt } from '@/features/account/sign-in-prompt';
import { usePlusIntro } from '@/features/plus/prompts';
import { stickerUri } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { appear, EASE_OUT } from '@/shared/motion';
import { hologram } from '@/shared/theme';
import { BAG_RATIO, FoilBag } from '@/shared/ui/foil-bag';
import { Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { usePacks } from './store';

/** Poşetin üstünden çıkan sticker'ların yeri (genişliğe oran) ve açısı. */
const SPOTS = [
  { x: 0, y: -0.6, turn: 4 }, { x: -0.33, y: -0.46, turn: -10 }, { x: 0.33, y: -0.46, turn: 12 },
  { x: -0.38, y: -0.12, turn: -8 }, { x: 0.38, y: -0.12, turn: 9 },
];
const OPEN_AT = 220;

export function PackReadyScreen() {
  const t = useStrings();
  const introducing = usePlusIntro();
  useSignInPrompt(!introducing);
  const still = useReducedMotion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === id));
  const { width, height } = useWindowDimensions();
  const area = Math.min(width, height * 0.5);
  const bag = { width: area * 0.5, height: area * 0.5 * BAG_RATIO };

  useEffect(() => {
    const timer = setTimeout(haptic.success, still ? 0 : OPEN_AT);
    return () => clearTimeout(timer);
  }, [still]);

  const rise = (x: number, y: number) =>
    new Keyframe({
      0: { opacity: 0, transform: [{ translateX: -x }, { translateY: -y }, { scale: 0.7 }] },
      20: { opacity: 1, transform: [{ translateX: -x * 0.8 }, { translateY: -y * 0.8 }, { scale: 0.76 }] },
      100: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }], easing: EASE_OUT },
    });

  return (
    <Screen>
      <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />
      <Title size={32} style={{ textAlign: 'center', marginTop: 8 }}>{t.packReady}</Title>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 28 }}>
        {pack && (
          <View style={bag}>
            {!still && hologram.map((color, i) => {
              const angle = Math.PI * (1.1 + (i / (hologram.length - 1)) * 0.8);
              const x = Math.cos(angle) * area * 0.52;
              const y = Math.sin(angle) * area * 0.8;
              return (
                <Animated.View
                  key={color}
                  entering={rise(x, y).duration(620).delay(OPEN_AT)}
                  style={{ position: 'absolute', left: bag.width / 2 + x, top: bag.height / 2 + y }}>
                  <View style={{ width: 9, height: 12, borderRadius: 2, backgroundColor: color, transform: [{ rotate: `${i * 50}deg` }] }} />
                </Animated.View>
              );
            })}
            {pack.stickers.slice(0, SPOTS.length).map((sticker, i) => {
              const spot = SPOTS[i];
              const size = area * 0.34;
              const x = spot.x * area;
              const y = spot.y * area;
              return (
                <Animated.View
                  key={sticker.id}
                  entering={still ? undefined : rise(x, y).duration(520).delay(OPEN_AT + i * 50)}
                  style={{ position: 'absolute', left: bag.width / 2 + x - size / 2, top: bag.height / 2 + y - size / 2 }}>
                  <Image source={{ uri: stickerUri(sticker.file) }} contentFit="contain" style={{ width: size, height: size, transform: [{ rotate: `${spot.turn}deg` }] }} />
                </Animated.View>
              );
            })}
            <Animated.View entering={still ? undefined : appear()}>
              <FoilBag width={bag.width} color={pack.color} title={pack.name} subtitle={t.stickers(pack.stickers.length)} image={{ uri: stickerUri(pack.stickers[0].file) }} />
            </Animated.View>
          </View>
        )}
      </View>
      <Button icon="chat" label={t.addToChat} onPress={() => router.push({ pathname: '/send', params: { id } })} />
      <Button tone="plain" label={t.toMyPacks} onPress={() => router.back()} />
    </Screen>
  );
}
