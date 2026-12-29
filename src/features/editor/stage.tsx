import { Canvas, Group } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector, usePanGesture, usePinchGesture, useRotationGesture, useSimultaneousGestures, useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, continuous } from '@/shared/theme';
import { Checkerboard } from '@/shared/ui/checkerboard';
import { Icon } from '@/shared/ui/icon';
import { LayerArt, layerSize } from './art';
import type { Fonts, Images } from './assets';
import { clampCenter, clampScale, hitTest, type Layer, type Placement, type Size, snapRotation, STAGE, toLocal } from './layers';

/** Parmak altındaki katmanın anlık hali; bırakınca kalıcı duruma yazılır. */
type Live = Placement & Size & { id: string };
const HANDLE = 32;
const HANDLE_REACH = 26;

function PlacedLayer({ layer, live, fonts, images }: {
  layer: Layer; live: SharedValue<Live | null>; fonts: Fonts; images: Images;
}) {
  const transform = useDerivedValue(() => {
    const current = live.get();
    const p = current?.id === layer.id ? current : layer;
    return [{ translateX: p.x }, { translateY: p.y }, { rotate: p.rotation }, { scale: p.scale }];
  });
  return <Group transform={transform}><LayerArt layer={layer} fonts={fonts} images={images} /></Group>;
}

function SelectionBox({ live, k }: { live: SharedValue<Live | null>; k: number }) {
  const box = useAnimatedStyle(() => {
    const l = live.get();
    if (!l) return { opacity: 0 };
    const width = l.width * l.scale * k;
    const height = l.height * l.scale * k;
    return {
      opacity: 1, width, height,
      transform: [{ translateX: l.x * k - width / 2 }, { translateY: l.y * k - height / 2 }, { rotate: `${l.rotation}rad` }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.box, box]}>
      <View style={[styles.handle, { left: -HANDLE / 2, top: -HANDLE / 2 }]}><Icon name="close" size={16} color={colors.background} weight={2.6} /></View>
      <View style={[styles.handle, { right: -HANDLE / 2, bottom: -HANDLE / 2 }]}><Icon name="resize" size={17} color={colors.background} weight={2.6} /></View>
    </Animated.View>
  );
}

export function Stage({ width, layers, selected, fonts, images, onSelect, onPlace, onRemove }: {
  width: number; layers: Layer[]; selected: Layer | null; fonts: Fonts; images: Images;
  onSelect: (id: string | null) => void; onPlace: (id: string, placement: Placement) => void; onRemove: (id: string) => void;
}) {
  const k = width / STAGE.width;
  const height = STAGE.height * k;
  const items: Live[] = layers.map((l) => ({
    id: l.id, x: l.x, y: l.y, scale: l.scale, rotation: l.rotation, ...layerSize(l, fonts),
  }));
  const chosen = items.find((i) => i.id === selected?.id) ?? null;

  const live = useSharedValue<Live | null>(null);
  const start = useSharedValue<Live | null>(null);
  const resizing = useSharedValue(false);
  const active = useSharedValue(0);

  useEffect(() => {
    // Sürükleme sürerken seçim değişirse parmağın altındaki konum korunur.
    if (active.get() === 0) live.set(chosen);
  });

  /** Seçili katmanın köşe tutamacı mı? -1 sil, 1 boyutlandır, 0 değil. */
  const handleAt = (x: number, y: number) => {
    'worklet';
    const l = live.get();
    if (!l) return 0;
    const p = toLocal(l, x, y);
    const w = (l.width * l.scale) / 2;
    const h = (l.height * l.scale) / 2;
    const reach = HANDLE_REACH / k;
    if (Math.hypot(p.x - w, p.y - h) < reach) return 1;
    if (Math.hypot(p.x + w, p.y + h) < reach) return -1;
    return 0;
  };
  const begin = () => {
    'worklet';
    active.set(active.get() + 1);
    start.set(live.get());
  };
  const finish = () => {
    'worklet';
    active.set(Math.max(0, active.get() - 1));
    const l = live.get();
    if (l && active.get() === 0) scheduleOnRN(onPlace, l.id, { x: l.x, y: l.y, scale: l.scale, rotation: l.rotation });
  };

  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      const x = e.x / k;
      const y = e.y / k;
      const current = live.get();
      if (current && handleAt(x, y) === -1) scheduleOnRN(onRemove, current.id);
      else scheduleOnRN(onSelect, hitTest(items, x, y)?.id ?? null);
    },
  });

  const pan = usePanGesture({
    minDistance: 4,
    onActivate: (e) => {
      'worklet';
      const x = (e.x - e.translationX) / k;
      const y = (e.y - e.translationY) / k;
      const resize = handleAt(x, y) === 1;
      resizing.set(resize);
      if (!resize) {
        const hit = hitTest(items, x, y);
        if (hit && hit.id !== live.get()?.id) {
          live.set(hit);
          scheduleOnRN(onSelect, hit.id);
        }
      }
      begin();
    },
    onUpdate: (e) => {
      'worklet';
      const from = start.get();
      const l = live.get();
      if (!from || !l) return;
      const dx = e.translationX / k;
      const dy = e.translationY / k;
      if (!resizing.get()) {
        live.set({ ...l, ...clampCenter(from.x + dx, from.y + dy) });
        return;
      }
      const x = e.x / k - from.x;
      const y = e.y / k - from.y;
      const x0 = x - dx;
      const y0 = y - dy;
      live.set({
        ...l,
        scale: clampScale((from.scale * Math.hypot(x, y)) / Math.max(1, Math.hypot(x0, y0))),
        rotation: snapRotation(from.rotation + Math.atan2(y, x) - Math.atan2(y0, x0)),
      });
    },
    onDeactivate: () => {
      'worklet';
      finish();
    },
  });

  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet';
      begin();
    },
    onUpdate: (e) => {
      'worklet';
      const from = start.get();
      const l = live.get();
      if (from && l) live.set({ ...l, scale: clampScale(from.scale * e.scale) });
    },
    onDeactivate: () => {
      'worklet';
      finish();
    },
  });

  const rotate = useRotationGesture({
    onActivate: () => {
      'worklet';
      begin();
    },
    onUpdate: (e) => {
      'worklet';
      const from = start.get();
      const l = live.get();
      if (from && l) live.set({ ...l, rotation: snapRotation(from.rotation + e.rotation) });
    },
    onDeactivate: () => {
      'worklet';
      finish();
    },
  });

  const gesture = useSimultaneousGestures(tap, pan, pinch, rotate);

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height, alignSelf: 'center' }}>
        <View style={[styles.canvas, continuous]}>
          <Canvas style={{ width, height }}>
            <Checkerboard width={width} height={height} />
            <Group transform={[{ scale: k }]}>
              {layers.map((layer) => <PlacedLayer key={layer.id} layer={layer} live={live} fonts={fonts} images={images} />)}
            </Group>
          </Canvas>
        </View>
        {selected && <SelectionBox live={live} k={k} />}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  canvas: { borderRadius: 34, overflow: 'hidden' },
  box: { position: 'absolute', left: 0, top: 0, borderWidth: 2, borderColor: colors.text, borderStyle: 'dashed', borderRadius: 8 },
  handle: { position: 'absolute', width: HANDLE, height: HANDLE, borderRadius: HANDLE / 2, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
});
