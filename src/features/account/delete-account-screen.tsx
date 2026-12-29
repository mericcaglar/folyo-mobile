import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { useSession } from '@/features/session/store';
import { api } from '@/shared/api/client';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Floating } from '@/shared/ui/living';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Row, Rows, SwitchRow } from '@/shared/ui/rows';
import { Screen } from '@/shared/ui/screen';
import { toast, toastDone } from '@/shared/ui/toast';

export function DeleteAccountScreen() {
  const t = useStrings();
  const startOver = useSession((s) => s.startOver);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (busy) return;
    setBusy(true);
    try {
      await api('/me', { method: 'DELETE' });
      await startOver();
      haptic.error();
      router.dismissTo('/');
      toastDone(t.accountDeleted);
    } catch {
      haptic.error();
      toast(t.actionFailed);
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Glow color="#4C9BE8" opacity={0.27} y="26%" />
      <TopBar left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} />
      <View style={{ alignItems: 'center' }}><Floating><Character id="kopek" face="aglayan" size={200} /></Floating></View>
      <Title size={31} style={{ textAlign: 'center' }}>{t.leavingUs}</Title>
      <Body style={{ textAlign: 'center', marginTop: 10, marginBottom: 22 }}>{t.leavingUsBody}</Body>
      <Rows>
        <Row icon="chat" title={t.chatsStay} detail={t.chatsStayBody} />
        <Row icon="card" title={t.cancelPlus} detail={Platform.OS === 'ios' ? t.cancelPlusIos : t.cancelPlusAndroid} />
        <SwitchRow title={t.iAmSure} value={sure} onChange={setSure} />
      </Rows>
      <View style={{ flex: 1 }} />
      <View style={{ gap: 9 }}>
        <Button label={t.iStay} onPress={() => router.back()} />
        <Button tone="danger" label={t.deleteAccount} disabled={!sure || busy} onPress={remove} />
      </View>
    </Screen>
  );
}
