import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { useFullScreenAd } from '@/features/ads/full-screen';
import { coverOf, usePacks } from '@/features/packs/store';
import type { CharacterId, FaceId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { appear } from '@/shared/motion';
import { colors } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Glow } from '@/shared/ui/glow';
import { Floating } from '@/shared/ui/living';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { AppTile } from './app-tile';
import { type ChatApp, stickersFor, targetColors } from './targets';
import { useSend } from './use-send';

const STORE = Platform.select({
  ios: 'itms-apps://apps.apple.com/app/id310633997',
  default: 'market://details?id=com.whatsapp',
});

export function SendScreen() {
  const t = useStrings();
  const { id, target } = useLocalSearchParams<{ id: string; target: ChatApp }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === id));
  const send = useSend(target, pack);
  const showAd = useFullScreenAd(send.step === 'done');
  const leave = () => {
    router.back();
    showAd();
  };
  const home = () => {
    router.dismissTo('/');
    showAd();
  };
  const short = useWindowDimensions().height < 720;
  if (!pack) return null;
  const { background, text } = targetColors[target];
  const sent = stickersFor(target, pack);
  const leftOut = pack.stickers.length - sent.length;
  const cover = sent[0] ?? pack.stickers[0];

  return (
    <Screen>
      <Glow color={background} opacity={0.27} />
      <TopBar left={<IconButton name="close" label={t.close} onPress={leave} />} />
      {send.step === 'ready' && (
        <>
          <View style={styles.hero}>
            <View style={{ transform: [{ rotate: '-7deg' }], zIndex: 1 }}>
              <FoilBag width={short ? 130 : 176} color={pack.color} title={pack.name} subtitle={t.stickers(sent.length)} cover={coverOf(cover)} />
            </View>
            <AppTile target={target} size={104} style={styles.app} />
          </View>
          <Title size={32}>{t.sendTitle[target]}</Title>
          <View style={{ marginTop: 14, marginBottom: 12 }}>
            {Object.values(t.sendSteps[target]).map(([title, detail], i) => (
              <View key={title} style={styles.step}>
                <View style={styles.number}><Text maxFontSizeMultiplier={1.2} style={styles.numberText}>{i + 1}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text maxFontSizeMultiplier={1.3} style={styles.stepTitle}>{title}</Text>
                  <Text maxFontSizeMultiplier={1.3} style={styles.stepDetail}>{detail}</Text>
                </View>
              </View>
            ))}
          </View>
          {leftOut > 0 && <Body style={{ fontSize: 14, marginBottom: 12 }}>{t.leftOut(leftOut)}</Body>}
          <Button label={t.openApp[target]} disabled={send.busy} onPress={send.open} background={background} color={text} />
        </>
      )}
      {send.step === 'ask' && target !== 'imessage' && (
        <Message character="hayalet" face="saskin" title={t.didItWork} body={t.didItWorkBody[target]}>
          <Button label={t.itWorked} onPress={send.finish} />
          <Button tone="secondary" label={t.itDidNot} onPress={send.failed} />
        </Message>
      )}
      {send.step === 'old' && (
        <Message character="uzayli" face="uykulu" title={t.oldWhatsApp} body={t.oldWhatsAppBody}>
          <Button background={background} color={text} label={t.openStore} onPress={() => STORE && Linking.openURL(STORE).catch(() => {})} />
          <Button tone="secondary" label={t.retry} onPress={send.retry} />
          <Button tone="plain" label={t.writeToUs} onPress={() => router.push('/settings/help')} />
        </Message>
      )}
      {send.step === 'done' && (
        <Message character="kedi" face="kahkaha" title={t.goSend} body={t.goSendBody[target]}>
          <Button icon={target} label={t.goToChat} onPress={send.openChat} background={background} color={text} />
          <Button tone="secondary" label={t.addElsewhere} onPress={() => router.back()} />
          <Button tone="plain" label={t.shareAsVideoToo} onPress={() => router.push({ pathname: '/clip', params: { packId: pack.id, ...(cover && { sticker: cover.id }) } })} />
          <Button tone="plain" label={t.toHome} onPress={home} />
        </Message>
      )}
    </Screen>
  );
}

function Message({ character, face, title, body, children }: {
  character: CharacterId; face: FaceId; title: string; body: string; children: ReactNode;
}) {
  const still = useReducedMotion();
  return (
    <>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View entering={still ? undefined : appear()}>
          <Floating><Character id={character} face={face} size={250} /></Floating>
        </Animated.View>
        <Title size={34} style={{ textAlign: 'center' }}>{title}</Title>
        <Body style={{ textAlign: 'center', marginTop: 10 }}>{body}</Body>
      </View>
      <View style={{ gap: 9 }}>{children}</View>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  app: { marginLeft: -10, transform: [{ rotate: '9deg' }] },
  step: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14 },
  number: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  numberText: { color: colors.text, fontSize: 17, fontWeight: '800' },
  stepTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  stepDetail: { color: colors.textSecondary, fontSize: 14 },
});
