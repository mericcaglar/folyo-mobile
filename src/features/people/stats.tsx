import { Text, View } from 'react-native';

import { compact } from '@/shared/format';
import { useLanguage } from '@/shared/i18n';
import { colors, fonts } from '@/shared/theme';

export function Stats({ items }: { items: { value: number; label: string }[] }) {
  const language = useLanguage();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 34, marginVertical: 18 }}>
      {items.map(({ value, label }) => (
        <View key={label} accessible style={{ alignItems: 'center', gap: 2 }}>
          <Text style={{ fontFamily: fonts.heading, color: colors.text, fontSize: 22, letterSpacing: -1 }}>{compact(value, language)}</Text>
          <Text style={{ color: colors.textSoft, fontSize: 13 }}>{label}</Text>
        </View>
      ))}
    </View>
  );
}
