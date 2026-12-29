import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { gutter } from '@/shared/theme';
import { Icon } from '@/shared/ui/icon';
import { StickerArt } from '@/shared/ui/sticker-art';
import { Touch } from '@/shared/ui/touch';
import type { SingleSticker } from '../api';

/** 350 genişlikte yerler: x, y, boy, açı. */
const PLACES = [
  [-10, 0, 176, -7], [196, 6, 150, 6], [152, 150, 98, 12], [-6, 190, 158, 8],
  [200, 218, 150, -8], [126, 322, 100, -10], [-12, 376, 168, -5], [192, 384, 160, 7],
] as const;
export const SCATTERED = PLACES.length;

/** Masaya dökülmüş gibi duran tekli sticker'lar. */
export function Scattered({ items }: { items: SingleSticker[] }) {
  const k = (useWindowDimensions().width - gutter * 2) / 350;
  const shown = items.slice(0, SCATTERED);
  const height = Math.max(...shown.map((_, i) => PLACES[i][1] + PLACES[i][2]));
  return (
    <View style={{ height: height * k + 16 }}>
      {shown.map((sticker, i) => {
        const [x, y, size, turn] = PLACES[i];
        return (
          <View key={sticker.id} style={{ position: 'absolute', left: x * k, top: y * k, zIndex: size < 120 ? 2 : 1, transform: [{ rotate: `${turn}deg` }] }}>
            <Touch
              accessibilityLabel={sticker.label ?? sticker.emojis.join(' ')}
              onPress={() => router.push({ pathname: '/sticker', params: { sticker: sticker.id, remote: sticker.pack.id, alone: '1' } })}>
              <StickerArt uri={sticker.animated ? sticker.url : sticker.thumbUrl} framed={sticker.animated} size={size * k} />
              {sticker.audioUrl && <View style={styles.sound}><Icon name="sound" size={14} /></View>}
            </Touch>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sound: { position: 'absolute', right: 6, top: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(15,15,17,0.72)', alignItems: 'center', justifyContent: 'center' },
});
