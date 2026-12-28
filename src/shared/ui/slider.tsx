import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { colors } from '@/shared/theme';

export function Slider({ value, min, max, label, onChange }: {
  value: number; min: number; max: number; label: string; onChange: (value: number) => void;
}) {
  const [width, setWidth] = useState(1);
  const clamp = (v: number) => Math.round(Math.min(max, Math.max(min, v)));
  const set = (event: { x: number }) => onChange(clamp(min + ((event.x - 14) / Math.max(1, width - 28)) * (max - min)));
  const pan = usePanGesture({ minDistance: 0, runOnJS: true, onBegin: set, onUpdate: set });
  const left = ((value - min) / (max - min)) * (width - 28);
  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onChange(clamp(value + (e.nativeEvent.actionName === 'increment' ? 6 : -6)))}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={styles.root}>
        <View style={styles.track} />
        <View style={[styles.track, { width: left + 14, backgroundColor: colors.text }]} />
        <View style={[styles.thumb, { left }]} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, height: 44, justifyContent: 'center' },
  track: { position: 'absolute', width: '100%', height: 6, borderRadius: 3, backgroundColor: colors.surface3 },
  thumb: { position: 'absolute', width: 28, height: 28, borderRadius: 14, backgroundColor: colors.text },
});
