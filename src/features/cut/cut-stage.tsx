import { Canvas, DashPathEffect, Image, Path, type SkImage } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, useLongPressGesture, usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { continuous } from '@/shared/theme';
import { Checkerboard } from '@/shared/ui/checkerboard';
import { Ripple } from '@/shared/ui/living';
import { CutArt, CutOutline } from './art';
import type { Bounds, CutStep, Stroke } from './mask';

const MIN_LASSO_POINTS = 12;

/** Fotoğraf, kesim önizlemesi ve parmakla çizme. */
export function CutStage({ photo, frame, width, height, steps, drawing, brush, disabled, label, onHold, onStroke }: {
  photo: SkImage | null; frame: Bounds; width: number; height: number; steps: CutStep[];
  /** null ise çizilmez, basılı tutunca `onHold` çalışır. */
  drawing: Stroke['kind'] | null;
  brush: number; disabled: boolean; label: string;
  onHold: (x: number, y: number) => void; onStroke: (stroke: Stroke) => void;
}) {
  const path = useSharedValue('');
  const points = useSharedValue(0);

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
      path.set(`M${e.x} ${e.y}L${e.x} ${e.y}`);
    },
    onUpdate: (e) => {
      'worklet';
      points.set(points.get() + 1);
      path.set(`${path.get()}L${e.x.toFixed(1)} ${e.y.toFixed(1)}`);
    },
    onFinalize: () => {
      'worklet';
      if (drawing && path.get()) scheduleOnRN(commit, drawing, path.get(), points.get());
    },
  });
  const hold = useLongPressGesture({
    enabled: drawing === null && !disabled,
    minDuration: 600,
    onActivate: (e) => {
      'worklet';
      scheduleOnRN(onHold, e.x, e.y);
    },
  });
  const gesture = useExclusiveGestures(draw, hold);
  const art = photo && { photo, frame, steps, live: drawing ? { path, kind: drawing, size: brush } : undefined };

  return (
    <GestureDetector gesture={gesture}>
      <View accessible accessibilityLabel={label} style={[styles.stage, continuous, { width, height }]}>
        <Canvas style={{ width, height }}>
          <Checkerboard width={width} height={height} />
          {photo && <Image image={photo} {...frame} fit="fill" opacity={steps.length ? 0.3 : 1} />}
          {art && steps.length > 0 && <CutOutline {...art} />}
          {art && steps.length > 0 && <CutArt {...art} />}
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
  );
}

const styles = StyleSheet.create({
  hint: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  finger: { width: 62, height: 62, borderRadius: 31, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.28)' },
  stage: { alignSelf: 'center', marginTop: 14, borderRadius: 34, overflow: 'hidden' },
});
