import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { EASE_OUT } from '@/shared/motion';
import { colors, continuous, fonts } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Icon } from '@/shared/ui/icon';
import { Swap } from '@/shared/ui/living';
import { Touch } from '@/shared/ui/touch';
import { MOODS } from '../moods';

const FACE = 46;

/** Rıhtımdaki surat: parmağın altındaki büyür, komşuları biraz. */
function DockFace({ i, finger, chosen, held, onPress }: { i: number; finger: SharedValue<number>; held: SharedValue<number>; chosen: boolean; onPress: () => void }) {
  const t = useStrings();
  const rest = useDerivedValue(() => withTiming(chosen ? 1.42 : 1, { duration: 220, easing: EASE_OUT }));
  const grow = useAnimatedStyle(() => {
    const reach = Math.max(0, 1 - Math.abs(finger.get() - i) / 2);
    return { transform: [{ scale: held.get() * (1 + 0.85 * reach * reach) + (1 - held.get()) * rest.get() }] };
  });
  return (
    <Touch feedback="select" accessibilityLabel={t.moods[MOODS[i].id]} accessibilityState={{ selected: chosen }} onPress={onPress} style={styles.face}>
      <Animated.View style={[{ transformOrigin: '50% 100%' }, grow]}><Character id="kedi" face={MOODS[i].face} size={FACE} /></Animated.View>
    </Touch>
  );
}

/** "Bugün nasılsın?": parmağı suratların üstünde gezdir, kedi ona döner. */
export function MoodCard() {
  const t = useStrings();
  const still = useReducedMotion();
  const [chosen, setChosen] = useState(0);
  const [width, setWidth] = useState(1);
  const finger = useSharedValue(0);
  const held = useSharedValue(0);
  const mood = MOODS[chosen];
  const choose = (i: number) => {
    haptic.select();
    setChosen(i);
  };
  const pan = usePanGesture({
    activeOffsetX: [-6, 6],
    failOffsetY: [-14, 14],
    onActivate: (event) => {
      'worklet';
      finger.set((event.x / width) * MOODS.length - 0.5);
      held.set(withTiming(still ? 0 : 1, { duration: 160, easing: EASE_OUT }));
    },
    onUpdate: (event) => {
      'worklet';
      const at = (event.x / width) * MOODS.length - 0.5;
      const before = Math.max(0, Math.min(MOODS.length - 1, Math.round(finger.get())));
      const now = Math.max(0, Math.min(MOODS.length - 1, Math.round(at)));
      finger.set(at);
      if (now !== before) scheduleOnRN(choose, now);
    },
    onFinalize: () => {
      'worklet';
      held.set(withTiming(0, { duration: 220, easing: EASE_OUT }));
    },
  });
  return (
    <View style={[styles.card, continuous]}>
      <Swap on={mood.id} style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="mood" cx="82%" cy="34%" rx="75%" ry="90%">
              <Stop offset="0" stopColor={mood.color} stopOpacity={0.65} />
              <Stop offset="1" stopColor={mood.color} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#mood)" />
        </Svg>
      </Swap>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={styles.question}>{t.howAreYou}</Text>
      <Swap on={mood.id} style={styles.cat}><Character id="kedi" face={mood.face} size={186} /></Swap>
      <Text numberOfLines={2} adjustsFontSizeToFit maxFontSizeMultiplier={1} accessibilityLiveRegion="polite" style={styles.name}>{t.moods[mood.id]}</Text>
      <Touch onPress={() => router.push({ pathname: '/browse', params: { mood: mood.value } })} style={styles.see}>
        <Text maxFontSizeMultiplier={1.2} style={styles.seeText}>{t.seeStickers}</Text>
        <Icon name="next" size={16} weight={2.8} />
      </Touch>
      <GestureDetector gesture={pan}>
        <View style={styles.dock} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {MOODS.map((item, i) => <DockFace key={item.id} i={i} finger={finger} held={held} chosen={i === chosen} onPress={() => setChosen(i)} />)}
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: 304, borderRadius: 38, backgroundColor: colors.surface, overflow: 'hidden' },
  question: { position: 'absolute', left: 22, top: 20, color: '#DCDCE2', fontSize: 16, fontWeight: '700' },
  name: { position: 'absolute', left: 21, top: 62, width: 176, height: 54, textAlignVertical: 'center', fontFamily: fonts.display, color: colors.text, fontSize: 31, lineHeight: 36, letterSpacing: -2 },
  see: { position: 'absolute', left: 21, top: 128, height: 44, paddingHorizontal: 17, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.16)', flexDirection: 'row', alignItems: 'center', gap: 5 },
  seeText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  cat: { position: 'absolute', right: 2, top: 14 },
  dock: { position: 'absolute', left: 10, right: 10, bottom: 12, height: 76, flexDirection: 'row', alignItems: 'flex-end' },
  face: { flex: 1, height: 64, alignItems: 'center', justifyContent: 'center' },
});
