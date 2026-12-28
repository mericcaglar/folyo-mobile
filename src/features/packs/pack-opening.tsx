import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe, useReducedMotion } from 'react-native-reanimated';
import Svg, { Ellipse } from 'react-native-svg';

import { stickerUri } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { EASE_IN_OUT, EASE_OUT } from '@/shared/motion';
import { gutter, hologram } from '@/shared/theme';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Glow } from '@/shared/ui/glow';
import { Floating } from '@/shared/ui/living';
import type { Pack } from './store';

/** Sahne 350 x 496; bütün yerler ona göre. */
export const STAGE = { width: 350, height: 496 };
const BAG = { x: 72, y: 226, width: 206 };
const SPOTS = [
  { x: 107, y: -2, size: 136, turn: 4 }, { x: -16, y: 48, size: 138, turn: -10 }, { x: 250, y: 42, size: 116, turn: 12 }, { x: 60, y: 118, size: 104, turn: -6 },
  { x: 186, y: 112, size: 104, turn: 8 }, { x: -18, y: 184, size: 112, turn: 8 }, { x: 256, y: 174, size: 114, turn: -9 },
];
const CONFETTI = Array.from({ length: 18 }, (_, i) => {
  const angle = Math.PI * (1.02 + (i / 17) * 0.96);
  const reach = i % 3 === 0 ? 1 : i % 3 === 1 ? 0.8 : 0.62;
  return { x: 175 + Math.cos(angle) * 190 * reach, y: 250 + Math.sin(angle) * 270 * reach, turn: i * 47, color: hologram[i % hologram.length] };
});
const MOUTH = { x: 175, y: 262 };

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

const burst = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.6 }] },
  35: { opacity: 1, transform: [{ scale: 1 }], easing: EASE_OUT },
  100: { opacity: 0.55, transform: [{ scale: 1.1 }], easing: EASE_IN_OUT },
}).duration(900).delay(TEAR);

/** Poşetin ağzından kendi yerine çıkar. */
const rise = (x: number, y: number) =>
  new Keyframe({
    0: { opacity: 0, transform: [{ translateX: -x }, { translateY: -y }, { scale: 0.7 }] },
    20: { opacity: 1, transform: [{ translateX: -x * 0.8 }, { translateY: -y * 0.8 }, { scale: 0.76 }], easing: Easing.linear },
    100: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }], easing: EASE_OUT },
  });

/** Bir kez oynar; yeniden oynatmak için `key` değiştirilir. Hareket azaltılmışsa paket açık gelir. */
export function PackOpening({ pack, scale }: { pack: Pack; scale: number }) {
  const t = useStrings();
  const still = useReducedMotion();
  const width = BAG.width * scale;
  const height = Math.round(width * 1.266);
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
    <View style={{ width: STAGE.width * scale, height: STAGE.height * scale }}>
      <Animated.View entering={still ? undefined : burst} style={[StyleSheet.absoluteFill, { left: -gutter, right: -gutter, opacity: 0.55 }]}><Glow color="#FFFFFF" opacity={0.32} y="50%" width="50%" /></Animated.View>
      {CONFETTI.map(({ x, y, turn, color }, i) => (
        <Animated.View
          key={i} entering={still ? undefined : rise((x - MOUTH.x) * scale, (y - MOUTH.y) * scale).duration(760).delay(RISE + (i % 5) * 24)}
          style={{ position: 'absolute', left: x * scale, top: y * scale }}>
          <View style={{ width: i % 2 ? 8 : 11, height: i % 2 ? 12 : 8, borderRadius: 2, backgroundColor: color, transform: [{ rotate: `${turn}deg` }] }} />
        </Animated.View>
      ))}
      {/* Poşetin karanlık içi; önünde sticker'lar, onların önünde poşetin gövdesi durur. */}
      <Animated.View entering={still ? undefined : drop} style={{ position: 'absolute', left: BAG.x * scale, top: BAG.y * scale + strip - 9 * scale }}>
        <Svg width={width} height={20 * scale}><Ellipse cx={width / 2} cy={10 * scale} rx={width * 0.47} ry={9 * scale} fill="#0A0A0C" /></Svg>
      </Animated.View>
      {pack.stickers.slice(0, SPOTS.length).map((sticker, i) => {
        const { x, y, size, turn } = SPOTS[i];
        const side = size * scale;
        return (
          <Animated.View
            key={sticker.id} entering={still ? undefined : rise((x + size / 2 - MOUTH.x) * scale, (y + size / 2 - MOUTH.y) * scale).duration(700).delay(RISE + i * 60)}
            style={{ position: 'absolute', left: x * scale, top: y * scale }}>
            <Floating delay={RISE + 800 + i * 220}>
              <Image source={{ uri: stickerUri(sticker.file) }} contentFit="contain" style={{ width: side, height: side, transform: [{ rotate: `${turn}deg` }] }} />
            </Floating>
          </Animated.View>
        );
      })}
      <Animated.View entering={still ? undefined : drop} style={{ position: 'absolute', left: BAG.x * scale, top: BAG.y * scale }}>
        <View style={{ marginTop: strip, marginHorizontal: -24, paddingHorizontal: 24, height: height - strip + 40, marginBottom: -40, overflow: 'hidden' }}>
          <View style={{ marginTop: -strip }}>{bag}</View>
        </View>
        {/* Bitince görünmez kalır: poşetin üstü açılmıştır. */}
        <Animated.View entering={still ? undefined : rip} style={{ position: 'absolute', left: 0, top: 0, width, height: strip, overflow: 'hidden', opacity: 0 }}>{bag}</Animated.View>
      </Animated.View>
    </View>
  );
}
