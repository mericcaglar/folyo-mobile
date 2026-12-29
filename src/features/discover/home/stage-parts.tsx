import { Image } from 'expo-image';
import { StyleSheet, Text, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { FOILS, foilFor } from '@/shared/foils';
import { fonts, mix } from '@/shared/theme';
import { fitTitle } from '@/shared/title-lines';
import { BAG_RATIO, TearableBag } from '@/shared/ui/foil-bag';
import { StickerArt } from '@/shared/ui/sticker-art';
import { Shine, type Tilt } from '@/shared/ui/tilt';
import { Touch } from '@/shared/ui/touch';
import type { PackCard, RemoteSticker } from '../api';
import { FALLBACK_COLOR, remoteCover } from '../pack-card';
import { clamp, spillAt, wrap } from './stage-math';

export const STAGE = 650;
export const BAG = { width: 222, height: Math.round(222 * BAG_RATIO), top: 183 };
const CENTER = 195;
/** Adın yeri: üst çubuğun altı ile poşetin ağzı arası. */
const TITLE = { height: BAG.top - 56 - 12, line: 1.02 };
/** Yırtılırken poşetin titremesi: tam yırtılınca sıfırda biter. */
const TREMBLE = Math.PI * 12;

/** Sahneyi yöneten değerler. `open`: 0 kapalı, 1 sticker'lar dağılmış. */
export type StageState = Tilt & { pos: SharedValue<number>; tear: SharedValue<number>; fly: SharedValue<number>; open: SharedValue<number>; bob: SharedValue<number> };
type Place = { pack: PackCard; index: number; count: number; state: StageState };

/** Paketin rengi sahneyi boyar. */
export function StageGlow({ pack, index, count, state }: Place) {
  const color = FOILS[foilFor(pack.color ?? FALLBACK_COLOR)].color;
  const shown = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.abs(wrap(index - state.pos.get(), count)) * 1.15) }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, shown]}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={`top${index}`} cx="50%" cy="14%" rx="120%" ry="49%">
            <Stop offset="0" stopColor={mix(color, '#000000', 0.35)} stopOpacity={0.8} />
            <Stop offset="0.72" stopColor={mix(color, '#000000', 0.35)} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={`mid${index}`} cx="50%" cy="50%" rx="58%" ry="36%">
            <Stop offset="0" stopColor={mix(color, '#FFFFFF', 0.25)} stopOpacity={0.72} />
            <Stop offset="0.38" stopColor={color} stopOpacity={0.4} />
            <Stop offset="0.74" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#top${index})`} />
        <Rect width="100%" height="100%" fill={`url(#mid${index})`} />
      </Svg>
    </Animated.View>
  );
}

/** Poşetin arkasındaki dev ad. */
export function StageTitle({ pack, index, count, state, top }: Place & { top: number }) {
  const { width } = useWindowDimensions();
  const fit = fitTitle(pack.title, { width: width - 44, size: 64, spacing: -0.07 });
  // İki satır üst çubuğa taşmasın.
  const size = Math.min(fit.size, TITLE.height / (fit.lines.length * TITLE.line));
  const move = useAnimatedStyle(() => {
    const d = wrap(index - state.pos.get(), count);
    return {
      opacity: Math.max(0, 1 - Math.abs(d) * 1.9) * (1 - state.open.get()),
      transform: [{ translateX: d * 170 }, { skewX: `${d * -14}deg` }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.title, { top, height: TITLE.height }, move]}>
      {fit.lines.map((line, i) => (
        <Text key={i} numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.titleText, { fontSize: size, lineHeight: size * TITLE.line, letterSpacing: size * -0.07 }]}>{line}</Text>
      ))}
    </Animated.View>
  );
}

/** Sahnedeki poşet: ortadakine uzaklığına göre döner, küçülür, kararır. */
export function StageBag({ pack, index, count, state, top, active }: Place & { top: number; active: boolean }) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const color = pack.color ?? FALLBACK_COLOR;
  const torn = { tear: useActive(state.tear, active), fly: useActive(state.fly, active) };
  const { tear } = torn;
  const move = useAnimatedStyle(() => {
    const d = wrap(index - state.pos.get(), count);
    const far = Math.abs(d);
    const open = state.open.get();
    const near = 1 - Math.min(1, far);
    const tremble = still ? 0 : Math.sin(tear.get() * TREMBLE) * tear.get() * 1.5;
    return {
      zIndex: 10 - Math.round(far * 3),
      opacity: clamp((1.65 - far) * 2.4) * (1 - 0.5 * Math.min(1, far)) * (far > 0.5 ? 1 - open : 1),
      transform: [
        { perspective: 1000 },
        { translateX: d * 226 }, { translateY: far * 20 + near * ((state.bob.get() - 0.5) * 8 * (1 - open) + open * 155) },
        { rotateY: `${-clamp(d, -1, 1) * 40 + near * state.x.get() * 15}deg` },
        { rotateX: `${near * state.y.get() * -10}deg` },
        { rotateZ: `${d * 5 + tremble}deg` },
        { scale: (1 - 0.14 * far) * (1 - 0.5 * open * near) },
      ],
    };
  });
  const mirrored = useAnimatedStyle(() => ({ opacity: 0.3 * (1 - state.open.get()) }));
  return (
    <Animated.View pointerEvents="none" style={[styles.bag, { left: (width - BAG.width) / 2, top }, move]}>
      <Animated.View style={[styles.mirror, mirrored]}>
        <Image source={FOILS[foilFor(color)].mirror} contentFit="fill" style={{ flex: 1 }} />
      </Animated.View>
      <TearableBag
        width={BAG.width} color={color} cover={remoteCover(pack)} {...torn}
        shine={<Shine x={state.x} style={{ top: '17%', left: '2%', right: '2%', bottom: '2%' }} />}
      />
    </Animated.View>
  );
}

/** Yırtılma yalnız ortadaki poşete aittir; komşular hep kapalı durur. */
function useActive(value: SharedValue<number>, active: boolean) {
  const closed = useSharedValue(0);
  return active ? value : closed;
}

/** Sticker'ların sahnedeki yeri: ilk dördü kapalı poşetin çevresinde de görünür. */
const CLOSED = [[52, 219, 0.98, -14], [340, 193, 0.9, 13], [38, 381, 0.88, 9], [350, 381, 1.04, -10]] as const;
const OPENED = [[74, 133], [195, 121], [316, 133], [74, 255], [195, 245], [316, 255], [58, 381], [332, 381]] as const;
const STICKER = 96;
export const SPILL = OPENED.length;
/** Son üçü yırtılırken poşetin ağzından başını çıkarır. */
const PEEK = { first: 5, middle: 6, gap: 56, y: 269, rise: 72 };

/** Poşetten çıkıp dağılan sticker. */
export function Spilled({ sticker, order, index, count, state, top, opened, onPress }: Omit<Place, 'pack'> & {
  sticker: RemoteSticker; order: number; top: number; opened: boolean; onPress: () => void;
}) {
  const { width } = useWindowDimensions();
  const k = width / (CENTER * 2);
  const inside = order >= CLOSED.length;
  const peeks = order >= PEEK.first;
  const [fromX, fromY, fromScale, fromTurn] = inside ? [CENTER, 287, 0.4, 0] as const : CLOSED[order];
  const [toX, toY] = OPENED[order];
  const move = useAnimatedStyle(() => {
    const p = spillAt(state.open.get(), order, SPILL);
    const e = 1 - (1 - p) ** 3;
    const away = Math.abs(wrap(index - state.pos.get(), count));
    const tear = state.tear.get();
    const x0 = peeks ? CENTER + (order - PEEK.middle) * PEEK.gap : fromX;
    const y0 = peeks ? PEEK.y - tear * (PEEK.rise + (order === PEEK.middle ? 12 : 0)) : fromY;
    const scale0 = peeks ? 0.5 + 0.42 * tear : fromScale;
    const hidden = peeks ? tear < 0.02 : inside;
    return {
      opacity: Math.max(hidden ? clamp(p * 5) : 1, e) * clamp(1 - away * 2.4),
      transform: [
        { translateX: (x0 + (toX - x0) * e) * k - STICKER / 2 },
        { translateY: y0 + (toY - y0) * e - STICKER / 2 + (1 - e) * (state.bob.get() - 0.5) * (order % 2 ? 10 : -10) },
        { scale: scale0 + (1.12 - scale0) * e },
        { rotate: `${fromTurn * (1 - e) + (order % 2 ? 4 : -4) * e}deg` },
      ],
    };
  });
  return (
    <Animated.View entering={FadeIn.duration(220)} pointerEvents={opened ? 'auto' : 'none'} style={[styles.sticker, { top }, peeks && !opened && styles.behind]}>
      <Animated.View style={move}>
        <Touch disabled={!opened} accessibilityElementsHidden={!opened} accessibilityLabel={sticker.label ?? sticker.emojis.join(' ')} onPress={onPress}>
          <StickerArt uri={opened && sticker.animated ? sticker.url : sticker.thumbUrl} framed={sticker.animated} size={STICKER} />
        </Touch>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  title: { position: 'absolute', left: 0, right: 0, justifyContent: 'center' },
  titleText: { fontFamily: fonts.display, color: '#F5F5F7', textAlign: 'center' },
  bag: { position: 'absolute', width: BAG.width, height: BAG.height },
  mirror: { position: 'absolute', left: 0, right: 0, top: BAG.height - 3, height: BAG.height * 0.34 },
  sticker: { position: 'absolute', left: 0, width: STICKER, height: STICKER, zIndex: 12 },
  // Poşetin arkası, adın önü.
  behind: { zIndex: 1 },
});
