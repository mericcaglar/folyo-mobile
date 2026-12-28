import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';

export function UsernameField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const t = useStrings();
  return (
    <View style={[styles.field, continuous]}>
      <Text style={[styles.text, { color: colors.textSecondary }]}>@</Text>
      <TextInput
        accessibilityLabel={t.username} value={value} onChangeText={onChange} placeholder={t.usernameSample}
        placeholderTextColor={colors.placeholder} autoCapitalize="none" autoCorrect={false} spellCheck={false} returnKeyType="done"
        style={[styles.text, { flex: 1, paddingVertical: 0 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { height: 60, borderRadius: 30, backgroundColor: colors.surface2, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, gap: 2 },
  text: { color: colors.text, fontSize: 20, fontWeight: '700' },
});
