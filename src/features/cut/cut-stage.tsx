import { Canvas, Circle, DashPathEffect, Group, Image, Path, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, useLongPressGesture, usePanGesture } from 'react-native-gesture-handler';
import { Easing, ReduceMotion, useAnimatedReaction, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/shared/haptics';
import { PRESS } from '@/shared/motion';
import { continuous } from '@/shared/theme';
import { Checkerboard } from '@/shared/ui/checkerboard';
import { Ripple } from '@/shared/ui/living';
import { CutArt, CutOutline } from './art';
import { PreviewToggle } from './cut-toolbar';
import type { Bounds, CutStep, Stroke } from './mask';

const MIN_LASSO_POINTS = 12;
/** Bu kadar basılı tutunca kesilir; kontur aynı sürede belirir. */
const HOLD = 600;
/** Parmak dururken hızlanan tıkırtılar (ms). İlk dokunuşu ve kesilişi ayrıca hissedilir. */
const TICKS = [170, 310, 420, 505, 570];

/** Fotoğraf, kesim önizlemesi ve parmakla çizme. */
export function CutStage({ photo, frame, width, height, steps, ghost, drawing, brush, disabled, label, onPress, onRelease, onHold, onStroke }: {
  photo: SkImage | null; frame: Bounds; width: number; height: number; steps: CutStep[];
  /** Basılı tutarken bulunan maske; henüz kesilmedi. */
  ghost: SkImage | null;
  /** null ise çizilmez, basılı tutunca `onHold` çalışır. */
  drawing: Stroke['kind'] | null;
  brush: number; disabled: boolean; label: string;
  onPress: (x: number, y: number) => void; onRelease: () => void;
  onHold: (x: number, y: number) => void; onStroke: (stroke: Stroke) => void;
}) {
  const path = useSharedValue('');
  const points = useSharedValue(0);
  const finger = useSharedValue({ x: 0, y: 0 });
  const touching = useSharedValue(0);
  const held = useSharedValue(0);
  const cutDone = useSharedValue(false);
  const [preview, setPreview] = useState(false);
  const cx = useDerivedValue(() => finger.get().x);
  const cy = useDerivedValue(() => finger.get().y);

  useAnimatedReaction(() => TICKS.filter((at) => held.get() * HOLD >= at).length, (now, before) => {
    if (before !== null && now > before) scheduleOnRN(haptic.select);
  });

  // Canlı çizgi, kalıcı adım ekrana geldikten sonra silinir; arada boş kare kalmaz.
  useEffect(() => {
    path.set('');
  }, [steps, path]);

  const commit = (kind: Stroke['kind'], line: string, count: number) => {
    if (kind === 'lasso' && count <= MIN_LASSO_POINTS) path.set('');
    else onStroke({ kind, path: kind === 'lasso' ? `${line}Z` : line, size: brush });
  };

  const draw = usePanGesture({
    enabled: drawing !== null && !disabled && (drawing === 'lasso' || steps.length > 0),
    minDistance: 0,
    maxPointers: 1,
    onBegin: (e) => {
      'worklet';
      points.set(1);
      finger.set({ x: e.x, y: e.y });
      touching.set(1);
      if (drawing === 'lasso') scheduleOnRN(haptic.tap);
      path.set(`M${e.x} ${e.y}L${e.x} ${e.y}`);
    },
    onUpdate: (e) => {
      'worklet';
      points.set(points.get() + 1);
      finger.set({ x: e.x, y: e.y });
      path.set(`${path.get()}L${e.x.toFixed(1)} ${e.y.toFixed(1)}`);
    },
    onFinalize: () => {
      'worklet';
      touching.set(0);
      if (drawing && path.get()) scheduleOnRN(commit, drawing, path.get(), points.get());
    },
  });
  const hold = useLongPressGesture({
    enabled: drawing === null && !disabled,
    minDuration: HOLD,
    onBegin: (e) => {
      'worklet';
      cutDone.set(false);
      held.set(0);
      // Süre göstergesidir; hareket azaltılmışken de aynı hızda dolar.
      held.set(withTiming(1, { duration: HOLD, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
      scheduleOnRN(haptic.tap);
      scheduleOnRN(onPress, e.x, e.y);
    },
    onActivate: (e) => {
      'worklet';
      cutDone.set(true);
      scheduleOnRN(onHold, e.x, e.y);
    },
    onFinalize: () => {
      'worklet';
      if (cutDone.get()) return;
      held.set(withTiming(0, PRESS));
      scheduleOnRN(onRelease);
    },
  });
  const gesture = useExclusiveGestures(draw, hold);
  const art = photo && { photo, frame, steps, live: drawing ? { path, kind: drawing, size: brush } : undefined };

  const ring = drawing === 'erase' || drawing === 'restore';

  return (
    <View style={[styles.stage, continuous, { width, height }]}>
      <GestureDetector gesture={gesture}>
        <View accessible accessibilityLabel={label} style={{ width, height }}>
          <Canvas style={{ width, height }}>
            <Checkerboard width={width} height={height} />
            {photo && <Image image={photo} {...frame} fit="fill" opacity={!steps.length ? 1 : preview ? 0 : 0.3} />}
            {art && steps.length > 0 && <CutOutline {...art} />}
            {art && steps.length > 0 && <CutArt {...art} />}
            {photo && ghost && (
              <Group opacity={held}>
                <CutOutline photo={photo} frame={frame} steps={[{ kind: 'auto', mask: ghost }]} />
                <CutArt photo={photo} frame={frame} steps={[{ kind: 'auto', mask: ghost }]} />
              </Group>
            )}
            {ring && (
              <Group opacity={touching}>
                <Circle cx={cx} cy={cy} r={brush / 2 + 1.5} style="stroke" strokeWidth={1.5} color="rgba(0,0,0,0.45)" />
                <Circle cx={cx} cy={cy} r={brush / 2} style="stroke" strokeWidth={2} color="white" />
              </Group>
            )}
            {drawing === 'lasso' && (
              <Path path={path} style="stroke" strokeWidth={4} strokeCap="round" strokeJoin="round" color="white">
                <DashPathEffect intervals={[10, 9]} />
              </Path>
            )}
          </Canvas>
          {photo && drawing === null && steps.length === 0 && !disabled && (
            <View pointerEvents="none" style={styles.hint}>
              <Ripple size={92} color="#FFFFFF" />
              <View style={styles.finger} />
            </View>
          )}
        </View>
      </GestureDetector>
      {photo && steps.length > 0 && <PreviewToggle on={preview} onChange={setPreview} />}
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  finger: { width: 62, height: 62, borderRadius: 31, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.28)' },
  stage: { alignSelf: 'center', marginTop: 14, borderRadius: 34, overflow: 'hidden' },
});
