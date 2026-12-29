import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Waiting } from '@/shared/ui/waiting';
import { BlankBag } from '../blank-bag';
import { BAG, STAGE } from './stage-parts';

/** Paketler gelene kadar sahne. Boyu sahneyle aynıdır, altındakiler yerinden oynamaz. */
export function StageLoading() {
  const inset = useSafeAreaInsets().top;
  return (
    <View accessible accessibilityRole="progressbar" style={{ height: STAGE + inset, alignItems: 'center' }}>
      <Waiting style={[styles.title, { top: inset + 92 }]} />
      <BlankBag width={BAG.width} style={[styles.bag, { top: inset + BAG.top }]} />
      <Waiting style={styles.bar} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { position: 'absolute', width: 210, height: 44, borderRadius: 16 },
  bag: { position: 'absolute' },
  bar: { position: 'absolute', bottom: 28, width: 278, height: 62, borderRadius: 31 },
});
