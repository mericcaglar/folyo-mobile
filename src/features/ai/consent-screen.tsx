import { router } from 'expo-router';
import { Linking, ScrollView, View } from 'react-native';

import { useLanguage, useStrings } from '@/shared/i18n';
import { privacyUrl } from '@/shared/links';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Floating } from '@/shared/ui/living';
import { Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';
import { Screen } from '@/shared/ui/screen';
import { allowPhoto } from './api';
import { useDraw, useSelfie } from './use-draw';

/** Fotoğraf telefondan ilk kez çıkmadan önce sorulur. */
export function AiConsentScreen() {
  const t = useStrings();
  const language = useLanguage();
  const photo = useSelfie((s) => s.photo);
  const { busy, draw } = useDraw();
  return (
    <Screen>
      <Glow color="#FFC02E" opacity={0.23} y="24%" />
      <TopBar left={<IconButton name="back" label={t.back} disabled={busy} onPress={() => router.back()} />} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <View style={{ alignItems: 'center', marginVertical: 10 }}><Floating><Character id="robot" face="gulen" size={190} /></Floating></View>
        <Title size={28} style={{ marginBottom: 20 }}>{t.consentTitle}</Title>
        <Rows>
          <Row icon="auto" title={t.consentService} detail={t.consentServiceBody} />
          <Row icon="trash" title={t.consentDeleted} detail={t.consentDeletedBody} />
          <Row icon="lock" title={t.consentPrivate} detail={t.consentPrivateBody} />
          <Row icon="flag" title={t.privacy} onPress={() => Linking.openURL(privacyUrl(language))} />
        </Rows>
      </ScrollView>
      <Button label={busy ? t.aiStarting : t.consentAllow} disabled={busy || !photo} onPress={() => photo && draw({ kind: 'photo', photo: photo.uri, style: 'pelus' }, allowPhoto)} />
      <Button tone="plain" label={t.cancel} disabled={busy} onPress={() => router.back()} />
    </Screen>
  );
}
