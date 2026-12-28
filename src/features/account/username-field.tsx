import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Icon } from '@/shared/ui/icon';

export function UsernameField({ value, onChange, ring, checked, ...input }: {
  value: string; onChange: (text: string) => void;
  /** Kontrol sonucunun rengi. */
  ring?: string; checked?: boolean;
} & Pick<TextInputProps, 'autoFocus' | 'onSubmitEditing' | 'submitBehavior'>) {
  const t = useStrings();
  return (
    <View style={[styles.field, continuous, ring !== undefined && { borderColor: ring }]}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.text, { color: colors.textSecondary }]}>@</Text>
      <TextInput
        {...input}
        accessibilityLabel={t.username} value={value} onChangeText={onChange} placeholder={t.usernameSample}
        placeholderTextColor={colors.placeholder} autoCapitalize="none" autoCorrect={false} autoComplete="off" spellCheck={false}
        returnKeyType="done" maxFontSizeMultiplier={1.3} style={[styles.text, { flex: 1, paddingVertical: 0 }]}
      />
      {checked && <View style={styles.check}><Icon name="check" size={17} color={colors.background} weight={3.2} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    height: 60, borderRadius: 30, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.surface2,
    flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 14, gap: 2,
  },
  text: { color: colors.text, fontSize: 20, fontWeight: '700' },
  check: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#2FBF83', alignItems: 'center', justifyContent: 'center' },
});
