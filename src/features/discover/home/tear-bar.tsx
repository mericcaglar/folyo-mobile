import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { EASE_OUT } from '@/shared/motion';
import { colors } from '@/shared/theme';
import { Holo } from '@/shared/ui/holo';
import { Icon } from '@/shared/ui/icon';
import { clamp, tears } from './stage-math';

const WIDTH = 278;
const HEIGHT = 62;
const KNOB = 58;
const TRAVEL = WIDTH - KNOB - 4;
/** Yırtılırken bu kadar parçada bir tık hissedilir; son altısı daha serttir. */
const TEETH = 16;
const HARD = 10;

/** Topuzu sağa çektikçe poşetin ağzı yırtılır. */
export function TearBar({ tear, nudge, onTorn, onTouch }: {
  tear: SharedValue<number>;
  /** Dokunulmadan önceki kıpırtı, piksel. */
  nudge: SharedValue<number>;
  onTorn: () => void; onTouch: () => void;
}) {
  const t = useStrings();
  const pan = usePanGesture({
    activeOffsetX: [-6, 6],
    failOffsetY: [-14, 14],
    onBegin: () => {
      'worklet';
      scheduleOnRN(onTouch);
    },
    onUpdate: (event) => {
      'worklet';
      tear.set(clamp(event.translationX / TRAVEL));
    },
    onDeactivate: (event) => {
      'worklet';
      const now = tear.get();
      if (tears(now, event.velocityX)) {
        tear.set(withTiming(1, { duration: 120 + (1 - now) * 340, easing: EASE_OUT }, (finished) => {
          if (finished) scheduleOnRN(onTorn);
        }));
      } else tear.set(withTiming(0, { duration: 300, easing: EASE_OUT }));
    },
  });
  useAnimatedReaction(() => Math.floor(tear.get() * TEETH), (tooth, before) => {
    // Son diş, kopma titreşimiyle çakışmasın.
    if (before !== null && tooth > before && tooth < TEETH) scheduleOnRN(tooth > HARD ? haptic.toggle : haptic.select);
  });
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: tear.get() * TRAVEL + nudge.get() }] }));
  const filled = useAnimatedStyle(() => ({ transform: [{ translateX: tear.get() * TRAVEL + nudge.get() - WIDTH + KNOB + 4 }] }));
  const label = useAnimatedStyle(() => ({ opacity: 1 - clamp(tear.get() * 2.4) }));
  return (
    <GestureDetector gesture={pan}>
      <View
        accessible accessibilityRole="button" accessibilityLabel={t.pullToRip} accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={onTorn} onAccessibilityTap={onTorn} style={styles.bar}>
        <Animated.View style={[styles.fill, filled]}><Holo style={{ flex: 1 }} /></Animated.View>
        <Animated.View style={[styles.label, label]}>
          <Text maxFontSizeMultiplier={1.2} style={styles.text}>{t.pullToRip}</Text>
          <View style={{ flexDirection: 'row', opacity: 0.6 }}><Icon name="next" size={15} weight={2.8} /><View style={{ marginLeft: -8, opacity: 0.6 }}><Icon name="next" size={15} weight={2.8} /></View></View>
        </Animated.View>
        <Animated.View style={[styles.knobPlace, knob]}>
          <Holo style={styles.knobRing}><View style={styles.knob}><Icon name="next" size={27} weight={3.4} color={colors.background} /></View></Holo>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  bar: { width: WIDTH, height: HEIGHT, borderRadius: HEIGHT / 2, backgroundColor: 'rgba(36,36,42,0.92)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, width: WIDTH, borderTopRightRadius: HEIGHT / 2, borderBottomRightRadius: HEIGHT / 2, overflow: 'hidden' },
  label: { position: 'absolute', left: KNOB, right: 8, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  text: { color: colors.text, fontSize: 17, fontWeight: '700' },
  knobPlace: { position: 'absolute', left: 2, top: 2 },
  knobRing: { width: KNOB, height: KNOB, borderRadius: KNOB / 2, padding: 3 },
  knob: { flex: 1, borderRadius: KNOB / 2, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
