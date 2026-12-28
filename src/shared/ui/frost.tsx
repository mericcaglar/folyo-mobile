import { requireOptionalNativeModule } from 'expo';
import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View } from 'react-native';

// Android'de bulanıklık her karede pahalı; orada ve modülü olmayan eski derlemede zemin yalnız koyulaşır.
const BLURS = Platform.OS === 'ios' && requireOptionalNativeModule('ExpoBlur') !== null;

/** Altından geçen içeriği buzlu cam gibi gösteren zemin. */
export function Frost() {
  return (
    <>
      {BLURS && <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: BLURS ? 'rgba(18,18,21,0.62)' : 'rgba(18,18,21,0.96)' }]} />
      <View style={styles.line} />
    </>
  );
}

const styles = StyleSheet.create({
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.12)' },
});
