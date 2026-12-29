import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { FOILS, type FoilId } from '@/shared/foils';
import { compact } from '@/shared/format';
import { haptic } from '@/shared/haptics';
import { useLanguage, useStrings } from '@/shared/i18n';
import { profileUrl } from '@/shared/links';
import { EASE_OUT } from '@/shared/motion';
import { colors, continuous, fonts } from '@/shared/theme';
import { lineWidth } from '@/shared/title-lines';
import { Holo } from '@/shared/ui/holo';
import { Logo } from '@/shared/ui/logo';
import { QrCode } from '@/shared/ui/qr-code';
import { Shine, useTilt } from '@/shared/ui/tilt';

export const CARD = { width: 282, height: 352 };
const EDGE = 7;
const FOIL_IDS: FoilId[] = ['camgobegi', 'indigo', 'pembe', 'yesil', 'turuncu', 'mavi', 'mor', 'kirmizi', 'fistik'];

/** Kart ekrana arkası yarı dönük girer, önüne döner. */
const ENTER = { from: -150, delay: 160, duration: 800 };

/** Addaki harf aralığı, punto cinsinden. */
const SPACING = -0.07;

/** Kişinin kartı ve sayfası hep aynı renktedir; adından çıkar. */
export const foilOf = (name: string) => FOIL_IDS[Array.from(name).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % FOIL_IDS.length];

/** Üyelik kartı: elde döner, dokununca ya da yana çekince arkasındaki kare kod çıkar. */
export function MemberCard({ title, bio, foil, number, username, picture, stats }: {
  title: string; bio?: string | null; foil: FoilId;
  /** Kaçıncı üye olduğu. */
  number?: number;
  /** Yoksa kartın arkası da yoktur. */
  username: string | null;
  picture: ReactNode; stats: { value: number; label: string }[];
}) {
  const t = useStrings();
  const language = useLanguage();
  const still = useReducedMotion();
  const { x, y, sensor } = useTilt(CARD.width, CARD.height);
  const size = Math.min(24, (CARD.width - EDGE * 2 - 28) / lineWidth(title, SPACING));
  const flips = Boolean(username);
  const turn = useSharedValue(flips && !still ? ENTER.from : 0);
  const start = useSharedValue(0);
  useEffect(() => {
    if (turn.get() === ENTER.from) turn.set(withDelay(ENTER.delay, withTiming(0, { duration: ENTER.duration, easing: EASE_OUT })));
  }, [turn]);
  const settle = (to: number) => {
    'worklet';
    if (Math.round(to / 180) !== Math.round(start.get() / 180)) scheduleOnRN(haptic.cut);
    turn.set(withTiming(to, { duration: still ? 0 : 460, easing: EASE_OUT }));
  };
  const pan = usePanGesture({
    enabled: flips,
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onActivate: () => {
      'worklet';
      start.set(turn.get());
    },
    onUpdate: (event) => {
      'worklet';
      turn.set(start.get() + event.translationX * 0.85);
    },
    onDeactivate: (event) => {
      'worklet';
      const goal = turn.get() + event.velocityX * 0.06;
      // Bir çekişte en çok bir yüz döner.
      const from = Math.round(start.get() / 180);
      settle(Math.max(from - 1, Math.min(from + 1, Math.round(goal / 180))) * 180);
    },
  });
  const flip = () => {
    'worklet';
    start.set(turn.get());
    settle((Math.round(turn.get() / 180) + 1) * 180);
  };
  const tap = useTapGesture({ enabled: flips, onDeactivate: (event) => {
    'worklet';
    if (!event.canceled) flip();
  } });
  const gesture = useExclusiveGestures(pan, tap);

  const angle = useDerivedValue(() => turn.get() + x.get() * 15);
  // Android yüzeyin arkasını her zaman gizlemiyor; arkası dönük yüz saydam yapılır.
  const facing = (value: number) => {
    'worklet';
    return Math.cos((value * Math.PI) / 180) >= 0;
  };
  const front = useAnimatedStyle(() => ({ opacity: facing(angle.get()) ? 1 : 0, transform: [{ perspective: 900 }, { rotateX: `${y.get() * -11}deg` }, { rotateY: `${angle.get()}deg` }] }));
  const back = useAnimatedStyle(() => ({ opacity: facing(angle.get()) ? 0 : 1, transform: [{ perspective: 900 }, { rotateX: `${y.get() * -11}deg` }, { rotateY: `${angle.get() + 180}deg` }] }));

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.place} accessible accessibilityRole={flips ? 'button' : undefined} accessibilityHint={flips ? t.flipCard : undefined} onAccessibilityTap={flips ? flip : undefined}
        accessibilityLabel={[title, bio, ...stats.map(({ value, label }) => `${compact(value, language)} ${label}`)].filter(Boolean).join(', ')}>
        {sensor}
        <Animated.View style={[styles.side, front]}>
          <Holo style={[styles.edge, continuous]}>
            <View style={[styles.face, continuous]}>
              <Image source={FOILS[foil].whole} contentFit="fill" style={styles.texture} />
              <LinearGradient colors={['rgba(10,10,14,0.12)', 'rgba(10,10,14,0.1)', 'rgba(10,10,14,0.78)', 'rgba(10,10,14,0.92)']} locations={[0, 0.45, 0.76, 1]} style={StyleSheet.absoluteFill} />
              <Shine x={x} opacity={0.6} />
              {number !== undefined && <Text maxFontSizeMultiplier={1} style={styles.number}>No. {String(number).padStart(4, '0')}</Text>}
              <View style={styles.picture}>{picture}</View>
              <View style={styles.text}>
                <Text numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.name, { fontSize: size, letterSpacing: size * SPACING }]}>{title}</Text>
                {bio ? <Text numberOfLines={2} maxFontSizeMultiplier={1.1} style={styles.bio}>{bio}</Text> : null}
                <View style={styles.stats}>
                  {stats.map(({ value, label }, i) => (
                    <View key={label} style={[styles.stat, i > 0 && styles.divided]}>
                      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={styles.value}>{compact(value, language)}</Text>
                      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={styles.statLabel}>{label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </Holo>
        </Animated.View>
        {username && (
          <Animated.View style={[styles.side, back]}>
            <Holo style={[styles.edge, styles.back, continuous]}>
              <Logo size={34} color={colors.background} />
              <View style={[styles.code, continuous]}><QrCode value={profileUrl(username)} size={150} /></View>
              <Text maxFontSizeMultiplier={1.2} style={styles.scan}>{t.scanToFollow}</Text>
              <Shine x={x} opacity={0.5} />
            </Holo>
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  place: { width: CARD.width, height: CARD.height, alignSelf: 'center' },
  side: { position: 'absolute', width: CARD.width, height: CARD.height, borderRadius: 30, boxShadow: '0 22px 34px rgba(0,0,0,0.5)' },
  edge: { flex: 1, borderRadius: 30, padding: EDGE, overflow: 'hidden' },
  face: { flex: 1, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.surface },
  texture: { position: 'absolute', left: '-8%', top: '-12%', width: '116%', height: '124%' },
  number: { position: 'absolute', left: 14, top: 12, color: colors.text, fontSize: 13, fontWeight: '800', letterSpacing: 0.4 },
  picture: { position: 'absolute', left: 0, right: 0, top: 18, height: 200, alignItems: 'center', justifyContent: 'center' },
  text: { position: 'absolute', left: 12, right: 12, bottom: 14, alignItems: 'center' },
  name: { fontFamily: fonts.display, color: colors.text, lineHeight: 30, textAlign: 'center' },
  bio: { color: '#E4E4EA', fontSize: 14, lineHeight: 18, textAlign: 'center', marginTop: 1 },
  stats: { flexDirection: 'row', marginTop: 10 },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  divided: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: 'rgba(255,255,255,0.35)' },
  value: { color: colors.text, fontSize: 19, fontWeight: '800', fontVariant: ['tabular-nums'] },
  statLabel: { color: '#D6D6DC', fontSize: 12.5 },
  back: { alignItems: 'center', justifyContent: 'center', gap: 16 },
  code: { padding: 8, borderRadius: 22, backgroundColor: '#FFFFFF' },
  scan: { color: colors.background, fontSize: 16, fontWeight: '800' },
});
