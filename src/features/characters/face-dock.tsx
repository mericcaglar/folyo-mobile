import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { type CharacterId, FACE_IDS, type FaceId } from '@/shared/characters';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { EASE_OUT } from '@/shared/motion';
import { Character } from '@/shared/ui/character';

const COUNT = FACE_IDS.length;
const SMALL = 38;
/** Büyüyünce bulanmasın diye büyük çizilir, küçültülür. */
const DRAWN = 86;
const GLIDE = { duration: 160, easing: EASE_OUT };
/** Dururken yalnız seçili surat, parmak altındayken komşuları da büyür. */
const REST = { gain: 0.95, reach: 0.8 };
const TOUCHED = { gain: 1.25, reach: 1.5 };

function DockFace({ id, face, index, step, center, touched }: {
  id: CharacterId; face: FaceId; index: number; step: number; center: SharedValue<number>; touched: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const on = touched.get();
    const gain = REST.gain + (TOUCHED.gain - REST.gain) * on;
    const reach = REST.reach + (TOUCHED.reach - REST.reach) * on;
    const grown = gain * Math.exp(-(((center.get() - index) / reach) ** 2));
    return { zIndex: Math.round(grown * 10), transform: [{ translateY: -24 * grown }, { scale: ((1 + grown) * SMALL) / DRAWN }] };
  });
  return (
    <Animated.View style={[styles.face, { left: (index + 0.5) * step - DRAWN / 2 }, style]}>
      <Character id={id} face={face} size={DRAWN} />
    </Animated.View>
  );
}

/** 12 surat tek sırada; parmak kaydıkça altındaki büyür ve seçilir. */
export function FaceDock({ id, value, disabled, onChange }: { id: CharacterId; value: FaceId; disabled?: boolean; onChange: (face: FaceId) => void }) {
  const t = useStrings();
  const [width, setWidth] = useState(0);
  const step = width / COUNT;
  const selected = FACE_IDS.indexOf(value);
  const current = useSharedValue(selected);
  const touched = useSharedValue(0);
  // Yer, surat sırası cinsindendir. `from`dan `to`ya süzülür; `glide` bitince parmağı birebir izler.
  const from = useSharedValue(selected);
  const to = useSharedValue(selected);
  const glide = useSharedValue(1);
  const center = useDerivedValue(() => from.get() + (to.get() - from.get()) * glide.get());

  const move = (next: number) => {
    'worklet';
    from.set(from.get() + (to.get() - from.get()) * glide.get());
    to.set(next);
    glide.set(0);
    glide.set(withTiming(1, GLIDE));
  };

  // Zar atılınca ya da dokununca seçilen surata süzülür.
  useEffect(() => {
    current.set(selected);
    if (touched.get() === 0) move(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const choose = (index: number) => {
    haptic.select();
    onChange(FACE_IDS[index]);
  };
  const at = (x: number) => {
    'worklet';
    return Math.min(COUNT - 1, Math.max(0, Math.floor(x / step)));
  };
  const pick = (x: number) => {
    'worklet';
    const index = at(x);
    if (index === current.get()) return;
    current.set(index);
    scheduleOnRN(choose, index);
  };

  const pan = usePanGesture({
    enabled: !disabled,
    // Dikey harekette sayfa kayar.
    activeOffsetX: [-6, 6],
    failOffsetY: [-10, 10],
    onBegin: (e) => {
      'worklet';
      touched.set(withTiming(1, GLIDE));
      move(e.x / step - 0.5);
    },
    onUpdate: (e) => {
      'worklet';
      to.set(Math.min(COUNT - 0.5, Math.max(-0.5, e.x / step - 0.5)));
      pick(e.x);
    },
    onFinalize: () => {
      'worklet';
      touched.set(withTiming(0, GLIDE));
      move(current.get());
    },
  });
  const tap = useTapGesture({
    enabled: !disabled,
    onActivate: (e) => {
      'worklet';
      pick(e.x);
      move(current.get());
    },
  });
  const gesture = useExclusiveGestures(pan, tap);

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible accessibilityRole="adjustable" accessibilityLabel={t.faceNames[value]} accessibilityState={{ disabled }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          const next = selected + (e.nativeEvent.actionName === 'increment' ? 1 : -1);
          if (!disabled && next >= 0 && next < COUNT) choose(next);
        }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.dock}>
        {width > 0 && FACE_IDS.map((face, i) => (
          <DockFace key={face} id={id} face={face} index={i} step={step} center={center} touched={touched} />
        ))}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  dock: { height: 92, marginTop: 14 },
  face: { position: 'absolute', bottom: 10, width: DRAWN, height: DRAWN, transformOrigin: '50% 100%' },
});
