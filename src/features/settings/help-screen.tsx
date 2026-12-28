import * as Application from 'expo-application';
import { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { api } from '@/shared/api/client';
import { problemText } from '@/shared/api/problem';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { ListScreen } from '@/shared/ui/list-screen';
import { Floating } from '@/shared/ui/living';
import { Body, Button, text, Title } from '@/shared/ui/primitives';
import { toast } from '@/shared/ui/toast';

export function HelpScreen() {
  const t = useStrings();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = message.trim().length >= 3;

  async function send() {
    setBusy(true);
    try {
      await api('/support', {
        method: 'POST',
        body: { message: message.trim(), platform: Platform.OS, appVersion: Application.nativeApplicationVersion ?? undefined },
      });
      setMessage('');
      toast(t.messageSent);
    } catch (error) {
      toast(problemText(error, t));
    } finally {
      setBusy(false);
    }
  }
  return (
    <ListScreen late title={t.listening}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Title size={30}>{t.listening}</Title>
        <Floating><Character id="cay" face="havali" size={96} /></Floating>
      </View>
      {Object.values(t.questions).map(([question, answer]) => (
        <View key={question} style={[styles.card, continuous]}>
          <Text style={text.strong}>{question}</Text>
          <Body style={{ fontSize: 15, marginTop: 4 }}>{answer}</Body>
        </View>
      ))}
      <View style={{ gap: 10 }}>
        <Text style={text.strong}>{t.writeToUs}</Text>
        <TextInput
          multiline maxLength={3000} accessibilityLabel={t.yourMessage} placeholder={t.yourMessageSample} placeholderTextColor={colors.placeholder}
          value={message} onChangeText={setMessage} style={[styles.card, styles.input, continuous]}
        />
        <Button label={t.send} disabled={!ready || busy} onPress={send} />
      </View>
    </ListScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 22, padding: 16 },
  input: { minHeight: 120, color: colors.text, fontSize: 17, textAlignVertical: 'top' },
});
