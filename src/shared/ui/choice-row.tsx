import { StyleSheet, Text, View } from 'react-native';

import { colors, continuous } from '@/shared/theme';
import { Icon, type IconName } from './icon';
import { FoilFill } from './living';
import { Touch } from './touch';

/** Sayfadaki iki yoldan biri: ne olacağı üstte, karşılığı altta. `foil`: folyo+ yolu. */
export function ChoiceRow({ title, detail, icon, foil = false, disabled, onPress }: {
  title: string; detail: string; icon: IconName; foil?: boolean; disabled?: boolean; onPress: () => void;
}) {
  const ink = foil ? colors.background : colors.text;
  return (
    <Touch disabled={disabled} accessibilityLabel={`${title}, ${detail}`} onPress={onPress} style={[styles.row, continuous, disabled && { opacity: 0.4 }]}>
      {foil && <FoilFill duration={6000} />}
      <View style={{ flex: 1 }}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.title, { color: ink }]}>{title}</Text>
        <Text maxFontSizeMultiplier={1.3} style={[styles.detail, { color: foil ? ink : colors.textSecondary }]}>{detail}</Text>
      </View>
      <Icon name={icon} size={22} color={ink} />
    </Touch>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 76, borderRadius: 26, overflow: 'hidden', backgroundColor: colors.surface3, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12 },
  title: { fontSize: 18, fontWeight: '800' },
  detail: { fontSize: 14, fontWeight: '600' },
});
