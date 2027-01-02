import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { redeemCode } from '@/features/plus/subscription';
import { errorCode } from '@/shared/api/errors';
import { problemText } from '@/shared/api/problem';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { ListScreen } from '@/shared/ui/list-screen';
import { Body, Button } from '@/shared/ui/primitives';
import { toast, toastDone } from '@/shared/ui/toast';

export function CodeScreen() {
  const t = useStrings();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  async function use() {
    setBusy(true);
    try {
      await redeemCode(code.trim());
      router.back();
      toastDone(t.codeDone);
    } catch (error) {
      toast(errorCode(error) === 'code_not_found' ? t.codeWrong : problemText(error, t));
    } finally {
      setBusy(false);
    }
  }
  return (
    <ListScreen title={t.useCode}>
      <Body>{t.useCodeBody}</Body>
      <TextInput
        autoFocus autoCapitalize="characters" autoCorrect={false} maxLength={64} returnKeyType="done"
        accessibilityLabel={t.codeField} placeholder={t.codeField} placeholderTextColor={colors.placeholder}
        value={code} onChangeText={setCode} onSubmitEditing={() => { if (code.trim() && !busy) use(); }} style={[styles.input, continuous]}
      />
      <Button label={t.codeUse} disabled={!code.trim() || busy} onPress={use} />
    </ListScreen>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 58, borderRadius: 22, backgroundColor: colors.surface, paddingHorizontal: 16, color: colors.text, fontSize: 17 },
});
