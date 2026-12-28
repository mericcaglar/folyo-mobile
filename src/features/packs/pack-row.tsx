import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { stickerUri } from '@/shared/files';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Icon } from '@/shared/ui/icon';
import { text } from '@/shared/ui/primitives';
import { Touch } from '@/shared/ui/touch';
import { MAX_STICKERS, type Pack } from './store';

/** `adding`: pakete girecek sticker sayısı; sığmıyorsa paket seçilemez. */
export function PackRow({ pack, selected, adding = 1, onPress }: { pack: Pack; selected: boolean; adding?: number; onPress: () => void }) {
  const t = useStrings();
  const full = pack.stickers.length + adding > MAX_STICKERS;
  return (
    <Touch
      feedback="select" disabled={full} onPress={onPress}
      accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: full }}
      style={[packRow.row, continuous, selected && packRow.selected, full && { opacity: 0.5 }]}>
      <View style={[packRow.thumb, continuous, { backgroundColor: pack.color }]}>
        {pack.stickers[0] && <Image source={{ uri: stickerUri(pack.stickers[0].file) }} contentFit="contain" style={{ width: 46, height: 46 }} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={text.strong}>{pack.name}</Text>
        <Text style={text.small}>{full ? t.packFull : t.stickers(pack.stickers.length)}</Text>
      </View>
      {selected && <Icon name="check" weight={3.2} />}
    </Touch>
  );
}

export const packRow = StyleSheet.create({
  row: { minHeight: 82, borderRadius: 24, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.surface, padding: 11, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 13 },
  selected: { borderColor: colors.text },
  thumb: { width: 58, height: 58, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
