import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import type { Cover } from '@/shared/ui/foil-bag';
import { useStrings } from '@/shared/i18n';
import { mix } from '@/shared/theme';
import { Glow } from '@/shared/ui/glow';
import { StickerArt } from '@/shared/ui/sticker-art';
import { type Target, targetColors } from './targets';

/** Sticker'ın seçilen uygulamadaki hali: küçük bir sohbet. */
export function ChatScene({ target, cover, faded, size }: {
  target: Target; cover?: Cover; size: number;
  /** Bu uygulamaya hiçbiri gitmiyor. */
  faded: boolean;
}) {
  const t = useStrings();
  const color = targetColors[target].background;
  return (
    <Animated.View key={target} entering={FadeIn.duration(220)} exiting={FadeOut.duration(160)} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <View style={styles.glow}><Glow color={target === 'other' ? '#8A8A96' : color} opacity={0.55} y="52%" /></View>
      <View style={[styles.bubble, { left: 20, top: 4 }]}>
        <Text maxFontSizeMultiplier={1.1} style={[styles.name, { color: mix(target === 'other' ? '#8A8A96' : color, '#FFFFFF', 0.45) }]}>{t.chatFriend}</Text>
        <Text maxFontSizeMultiplier={1.1} style={styles.says}>{t.chatSays[target]}</Text>
      </View>
      {cover && <View style={[styles.sticker, { top: 62, opacity: faded ? 0.25 : 1 }]}><StickerArt uri={cover.uri} framed={cover.moves} size={size} /></View>}
      <View style={[styles.bubble, styles.laugh, { top: 62 + size * 0.62 }]}><Text maxFontSizeMultiplier={1} style={{ fontSize: 19 }}>😂😂</Text></View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', left: 0, right: 0, top: -120, bottom: -60 },
  bubble: { position: 'absolute', paddingHorizontal: 16, paddingTop: 11, paddingBottom: 12, borderRadius: 22, borderBottomLeftRadius: 6, backgroundColor: 'rgba(58,58,66,0.94)' },
  name: { fontSize: 13, fontWeight: '700' },
  says: { color: '#F5F5F7', fontSize: 16, fontWeight: '500' },
  sticker: { position: 'absolute', right: 22, transform: [{ rotate: '3deg' }] },
  laugh: { left: 20, paddingHorizontal: 15, paddingTop: 8, paddingBottom: 8 },
});
