import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';

import { updateMe } from '@/features/people/api';
import { errorCode } from '@/shared/api/errors';
import { useStrings } from '@/shared/i18n';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { cleanUsername, isUsername } from './username';
import { UsernameField } from './username-field';

/** Keşfet'te görünecek adı seçtirir. Giriş gerekmez; ad bu telefonun misafirine yazılır. */
export function AccountScreen() {
  const t = useStrings();
  const { packId } = useLocalSearchParams<{ packId?: string }>();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      await updateMe({ username: name });
      if (packId) router.replace({ pathname: '/publish/[id]', params: { id: packId } });
      else router.back();
    } catch (error) {
      const code = errorCode(error);
      toast(code === 'username_taken' ? t.usernameTaken : code === 'text_not_allowed' ? t.usernameRude : t.actionFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Screen>
        <Glow color="#8A6BFF" opacity={0.33} y="20%" />
        <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />
        <View style={{ alignItems: 'center', flexShrink: 1, overflow: 'hidden' }}><Character id="uzayli" face="goz" size={190} /></View>
        <Title size={31} style={{ textAlign: 'center', marginTop: 8, marginBottom: 24 }}>{t.accountTitle}</Title>
        <UsernameField value={name} onChange={(text) => setName(cleanUsername(text))} />
        <Body style={{ textAlign: 'center', marginTop: 12 }}>{name && !isUsername(name) ? t.usernameRule : t.accountBody}</Body>
        <View style={{ flex: 1 }} />
        <Button label={t.next} disabled={!isUsername(name) || busy} onPress={submit} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
