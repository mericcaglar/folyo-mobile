import { StyleSheet, View } from 'react-native';

import { colors } from '@/shared/theme';

const STEPS = 3;

export function Progress({ step }: { step: number }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: STEPS, now: step }} style={styles.row}>
      {Array.from({ length: STEPS }, (_, i) => <View key={i} style={[styles.step, i < step && { backgroundColor: colors.text }]} />)}
    </View>
  );
}

/** Adım ekranlarının üst satırı. */
export function StepTop({ step }: { step: number }) {
  return <View style={styles.top}><Progress step={step} /></View>;
}

const styles = StyleSheet.create({
  top: { height: 44, marginBottom: 14, flexDirection: 'row', alignItems: 'center' },
  row: { flex: 1, flexDirection: 'row', gap: 6 },
  step: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.surface3 },
});
