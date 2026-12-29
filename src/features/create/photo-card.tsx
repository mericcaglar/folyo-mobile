import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useStrings } from '@/shared/i18n';
import { colors, continuous, fonts, hologram } from '@/shared/theme';
import { Caption } from '@/shared/ui/caption';
import { Icon } from '@/shared/ui/icon';
import { Touch } from '@/shared/ui/touch';

const ART = 190;
const LOOP = 5200;
/** Kesilmiş ve yazısı basılmış hali; hareket azaltılmışsa bu durur. */
const DONE = 0.7;

/** Döngünün `from`-`to` arası 0'dan 1'e; yumuşak durur, aşmaz. */
const part = (time: number, from: number, to: number) => {
  'worklet';
  const x = Math.min(1, Math.max(0, (time - from) / (to - from)));
  return 1 - (1 - x) ** 3;
};

/** Fotoğraf taranır, içindeki kesilir, yazısı basılır; sonra baştan. */
function Demo({ word }: { word: string }) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const time = useSharedValue(DONE);

  useEffect(() => {
    if (still || !focused) return;
    time.set(0);
    time.set(withRepeat(withTiming(1, { duration: LOOP, easing: Easing.linear }), -1));
    return () => cancelAnimation(time);
  }, [still, focused, time]);

  const photo = useAnimatedStyle(() => {
    const shown = 1 - part(time.get(), 0.3, 0.4) + part(time.get(), 0.92, 1);
    return { opacity: shown, transform: [{ scale: 0.9 + 0.1 * shown }] };
  });
  const line = useAnimatedStyle(() => ({
    opacity: part(time.get(), 0.04, 0.08) - part(time.get(), 0.26, 0.31),
    transform: [{ translateY: Math.min(1, Math.max(0, (time.get() - 0.04) / 0.27)) * (ART - 4) }],
  }));
  const cut = useAnimatedStyle(() => {
    const gone = part(time.get(), 0.9, 0.96);
    return { opacity: part(time.get(), 0.31, 0.4) - gone, transform: [{ scale: 0.72 + 0.28 * part(time.get(), 0.31, 0.42) - 0.1 * gone }] };
  });
  const stamp = useAnimatedStyle(() => {
    const landed = part(time.get(), 0.5, 0.56);
    return { opacity: landed - part(time.get(), 0.9, 0.95), transform: [{ scale: 1.7 - 0.7 * landed }, { rotate: `${-8 * (1 - landed)}deg` }] };
  });

  return (
    <View pointerEvents="none" style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.photo, continuous, photo]}>
        <Image source={require('./sample-photo.webp')} contentFit="cover" style={[styles.fill, continuous, { borderRadius: 28 }]} />
      </Animated.View>
      <Animated.View style={[styles.line, line]}>
        <LinearGradient colors={hologram} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { borderRadius: 2 }]} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, cut]}>
        <Image source={require('@/assets/foto/pug.webp')} contentFit="contain" style={styles.fill} />
      </Animated.View>
      <Animated.View style={[styles.stamp, stamp]}><Caption width={ART} size={31}>{word}</Caption></Animated.View>
    </View>
  );
}

export function PhotoCard({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
  const t = useStrings();
  return (
    <Touch disabled={disabled} accessibilityLabel={`${t.photoCard.replace('\n', ' ')}, ${t.gallery}`} onPress={onPress} style={[styles.card, continuous]}>
      <Text maxFontSizeMultiplier={1.1} style={styles.title}>{t.photoCard}</Text>
      <Demo word={t.photoCardWord} />
      <View style={styles.pill}>
        <Icon name="photo" size={20} />
        <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={styles.pillText}>{t.gallery}</Text>
      </View>
    </Touch>
  );
}

const styles = StyleSheet.create({
  card: { height: 274, borderRadius: 36, overflow: 'hidden', backgroundColor: colors.text },
  title: { position: 'absolute', left: 22, top: 22, right: 22, fontFamily: fonts.display, color: colors.background, fontSize: 24, lineHeight: 28, letterSpacing: -1.4 },
  art: { position: 'absolute', right: 4, top: 80, width: ART, height: ART },
  fill: { width: '100%', height: '100%' },
  photo: { ...StyleSheet.absoluteFill, borderRadius: 28, boxShadow: '0 10px 24px rgba(0,0,0,0.25)' },
  line: { position: 'absolute', left: 0, right: 0, top: 0, height: 4, borderRadius: 2, boxShadow: '0 0 22px 7px rgba(190,150,255,0.7)' },
  stamp: { position: 'absolute', left: 0, bottom: 58 },
  pill: { position: 'absolute', left: 20, bottom: 20, minHeight: 50, borderRadius: 25, paddingHorizontal: 19, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: colors.background },
  pillText: { color: colors.text, fontSize: 16, fontWeight: '700' },
});
