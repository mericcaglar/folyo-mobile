import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useSession } from '@/features/session/store';
import { useStrings } from '@/shared/i18n';
import { colors } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Floating } from '@/shared/ui/living';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';
import { Screen } from '@/shared/ui/screen';
import { askTracking } from './tracking';

function Note({ color, children }: { color: string; children: string }) {
  return (
    <View style={{ backgroundColor: color, borderRadius: 9, paddingHorizontal: 11, paddingVertical: 5 }}>
      <Text maxFontSizeMultiplier={1.1} style={{ color: colors.background, fontSize: 18, fontWeight: '800' }}>{children}</Text>
    </View>
  );
}

/**
 * Apple kuralı: bu ekrandan sistem sorusuna tek bir "Devam" ile geçilir, atlanmaz; izin için yalvarılmaz,
 * karşılığında bir şey vaat edilmez. Tasarımdaki ağlayan kedi ve "Lütfen" notları bu yüzden yok.
 */
export function TrackingScreen() {
  const t = useStrings();
  const { onboarded, finishOnboarding } = useSession();
  const [busy, setBusy] = useState(false);
  async function next() {
    setBusy(true);
    await askTracking().catch((error) => console.warn('İzleme izni istenemedi', error));
    if (onboarded) router.back();
    else finishOnboarding();
  }
  return (
    <Screen>
      <Glow color="#5C6BFF" opacity={0.27} y="36%" />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 300, height: 290, alignItems: 'center', justifyContent: 'center' }}>
          <Floating><Character id="kedi" face="gulen" size={270} /></Floating>
          <View style={{ position: 'absolute', left: 0, top: 10, transform: [{ rotate: '-9deg' }] }}><Note color="#FFFFFF">{t.yourCall}</Note></View>
          <View style={{ position: 'absolute', right: 0, bottom: 44, transform: [{ rotate: '8deg' }] }}><Note color="#FFD23F">{t.noStrings}</Note></View>
        </View>
      </View>
      <Title size={32}>{t.trackingTitle}</Title>
      <Body style={{ marginTop: 10, marginBottom: 20 }}>{t.trackingBody}</Body>
      <Rows>
        <Row icon="card" title={t.adsRare} detail={t.adsRareBody} />
        <Row icon="lock" title={t.adsOff} detail={t.adsOffBody} />
      </Rows>
      <Button label={t.next} disabled={busy} onPress={next} style={{ marginTop: 24 }} />
    </Screen>
  );
}
