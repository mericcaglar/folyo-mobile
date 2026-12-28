import { StyleSheet, Text, View } from 'react-native';

import { stickerUri } from '@/shared/files';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Icon } from '@/shared/ui/icon';
import { text } from '@/shared/ui/primitives';
import { Touch } from '@/shared/ui/touch';
import { MAX_STICKERS, type Pack } from './store';

/** `adding`: pakete girecek sticker sayısı; sığmıyorsa paket seçilemez. */
export function PackRow({ pack, selected, adding = 1, limit = MAX_STICKERS, onPress }: { pack: Pack; selected: boolean; adding?: number; limit?: number; onPress: () => void }) {
  const t = useStrings();
  const full = pack.stickers.length + adding > limit;
  return (
    <Touch
      feedback="select" disabled={full} onPress={onPress}
      accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: full }}
      style={[packRow.row, continuous, selected && packRow.selected, full && { opacity: 0.5 }]}>
      <FoilBag width={48} color={pack.color} title="" image={pack.stickers[0] && { uri: stickerUri(pack.stickers[0].file) }} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={text.strong}>{pack.name}</Text>
        <Text style={text.small}>{full ? t.packFull(limit) : t.stickers(pack.stickers.length)}</Text>
      </View>
      <CheckMark on={selected} />
    </Touch>
  );
}

export function CheckMark({ on }: { on: boolean }) {
  return <View style={[packRow.check, on && packRow.checked]}>{on && <Icon name="check" size={15} weight={3.4} color={colors.background} />}</View>;
}

export const packRow = StyleSheet.create({
  row: { minHeight: 82, borderRadius: 26, backgroundColor: colors.surface, paddingVertical: 10, paddingLeft: 12, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 13 },
  selected: { backgroundColor: colors.surface3 },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#6C6C75', alignItems: 'center', justifyContent: 'center' },
  checked: { borderColor: colors.text, backgroundColor: colors.text },
});
