import { Image } from 'expo-image';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, Keyframe, useReducedMotion } from 'react-native-reanimated';

import { stickerUri } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { EASE_IN_OUT, EASE_OUT } from '@/shared/motion';
import { hologram } from '@/shared/theme';
import { BAG_RATIO, FoilBag } from '@/shared/ui/foil-bag';
import type { Pack } from './store';

/** Poşetin üstünden çıkan sticker'ların yeri (alana oran) ve açısı. */
const SPOTS = [
  { x: 0, y: -0.62, turn: 4 }, { x: -0.33, y: -0.5, turn: -10 }, { x: 0.33, y: -0.5, turn: 12 }, { x: -0.4, y: -0.16, turn: -8 },
  { x: 0.4, y: -0.16, turn: 9 }, { x: -0.36, y: 0.18, turn: 8 }, { x: 0.36, y: 0.18, turn: -9 },
];
/** ms: poşet iner, iki yana sallanır, üstü yırtılır, sticker'lar çıkar. Hepsi 2,3 saniye. */
const SWAY = 360;
const TEAR = 1000;
const RISE = 1240;
/** Yırtılan şeridin yüksekliği, poşet boyuna oran. */
const STRIP = 0.13;

const drop = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: -260 }, { rotate: '-6deg' }] },
  36: { opacity: 1, transform: [{ translateY: 0 }, { rotate: '0deg' }], easing: EASE_OUT },
  58: { opacity: 1, transform: [{ translateY: 0 }, { rotate: '-3.5deg' }], easing: EASE_IN_OUT },
  80: { opacity: 1, transform: [{ translateY: 0 }, { rotate: '3.5deg' }], easing: EASE_IN_OUT },
  100: { opacity: 1, transform: [{ translateY: 0 }, { rotate: '0deg' }], easing: EASE_IN_OUT },
}).duration(TEAR);

const rip = new Keyframe({
  0: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }] },
  100: { opacity: 0, transform: [{ translateX: 90 }, { translateY: -70 }, { rotate: '34deg' }], easing: EASE_OUT },
}).duration(420).delay(TEAR);

const rise = (x: number, y: number) =>
  new Keyframe({
    0: { opacity: 0, transform: [{ translateX: -x }, { translateY: -y }, { scale: 0.7 }] },
    20: { opacity: 1, transform: [{ translateX: -x * 0.8 }, { translateY: -y * 0.8 }, { scale: 0.76 }], easing: Easing.linear },
    100: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }], easing: EASE_OUT },
  });

/** Bir kez oynar; yeniden oynatmak için `key` değiştirilir. Hareket azaltılmışsa paket açık gelir. */
export function PackOpening({ pack, area }: { pack: Pack; area: number }) {
  const t = useStrings();
  const still = useReducedMotion();
  const width = area * 0.5;
  const height = width * BAG_RATIO;
  const strip = height * STRIP;

  useEffect(() => {
    if (still) {
      haptic.success();
      return;
    }
    const timers = [setTimeout(haptic.tap, SWAY), setTimeout(haptic.cut, TEAR), setTimeout(haptic.success, RISE + 200)];
    return () => timers.forEach(clearTimeout);
  }, [still]);

  const bag = <FoilBag width={width} color={pack.color} title={pack.name} subtitle={t.stickers(pack.stickers.length)} image={{ uri: stickerUri(pack.stickers[0].file) }} />;

  return (
    <View style={{ width, height }}>
      {!still && hologram.map((color, i) => {
        const angle = Math.PI * (1.1 + (i / (hologram.length - 1)) * 0.8);
        const x = Math.cos(angle) * area * 0.52;
        const y = Math.sin(angle) * area * 0.8;
        return (
          <Animated.View key={color} entering={rise(x, y).duration(700).delay(RISE)} style={{ position: 'absolute', left: width / 2 + x, top: height / 2 + y }}>
            <View style={{ width: 9, height: 12, borderRadius: 2, backgroundColor: color, transform: [{ rotate: `${i * 50}deg` }] }} />
          </Animated.View>
        );
      })}
      {pack.stickers.slice(0, SPOTS.length).map((sticker, i) => {
        const spot = SPOTS[i];
        const size = area * 0.32;
        const x = spot.x * area;
        const y = spot.y * area;
        return (
          <Animated.View
            key={sticker.id} entering={still ? undefined : rise(x, y).duration(700).delay(RISE + i * 60)}
            style={{ position: 'absolute', left: width / 2 + x - size / 2, top: height / 2 + y - size / 2 }}>
            <Image source={{ uri: stickerUri(sticker.file) }} contentFit="contain" style={{ width: size, height: size, transform: [{ rotate: `${spot.turn}deg` }] }} />
          </Animated.View>
        );
      })}
      <Animated.View entering={still ? undefined : drop}>
        <View style={{ marginTop: strip, marginHorizontal: -24, paddingHorizontal: 24, height: height - strip + 40, marginBottom: -40, overflow: 'hidden' }}>
          <View style={{ marginTop: -strip }}>{bag}</View>
        </View>
        {/* Bitince görünmez kalır: poşetin üstü açılmıştır. */}
        <Animated.View entering={still ? undefined : rip} style={{ position: 'absolute', left: 0, top: 0, width, height: strip, overflow: 'hidden', opacity: 0 }}>{bag}</Animated.View>
      </Animated.View>
    </View>
  );
}
