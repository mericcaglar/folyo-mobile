import { Text, View } from 'react-native';

import { compact } from '@/shared/format';
import { useLanguage } from '@/shared/i18n';
import { colors } from '@/shared/theme';

export function Stats({ items }: { items: { value: number; label: string }[] }) {
  const language = useLanguage();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 30, marginVertical: 14 }}>
      {items.map(({ value, label }) => (
        <View key={label} accessible style={{ alignItems: 'center', gap: 2 }}>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{compact(value, language)}</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{label}</Text>
        </View>
      ))}
    </View>
  );
}
