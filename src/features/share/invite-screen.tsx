import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Linking, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { targetColors } from '@/features/send/targets';
import type { CharacterId, FaceId } from '@/shared/characters';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { inviteUrl } from '@/shared/links';
import { appear } from '@/shared/motion';
import { colors } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast, toastDone } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';

/** Kalabalık: yer ve boy sahne genişliğine orandır. */
const CROWD: { id: CharacterId; face: FaceId; x: number; y: number; size: number; turn: string }[] = [
  { id: 'kedi', face: 'gulen', x: -0.06, y: 0.04, size: 0.46, turn: '-10deg' },
  { id: 'kopek', face: 'havali', x: 0.56, y: 0.04, size: 0.5, turn: '8deg' },
  { id: 'kalp', face: 'asik', x: 0.21, y: 0.22, size: 0.58, turn: '0deg' },
  { id: 'hayalet', face: 'kahkaha', x: 0.01, y: 0.58, size: 0.32, turn: '-8deg' },
  { id: 'robot', face: 'saskin', x: 0.68, y: 0.6, size: 0.32, turn: '8deg' },
];

export function InviteScreen() {
  const t = useStrings();
  const window = useWindowDimensions();
  const side = Math.min(window.width - 40, window.height * 0.4);
  return (
    <Screen style={{ overflow: 'hidden' }}>
      <Glow color="#F0559B" opacity={0.3} y="34%" />
      <TopBar left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: side, height: side * 0.92 }}>
          {CROWD.map(({ id, face, x, y, size, turn }, i) => (
            <Animated.View key={id} entering={appear(i * 50)} style={{ position: 'absolute', left: x * side, top: y * side }}>
              <Character id={id} face={face} size={size * side} style={{ transform: [{ rotate: turn }] }} />
            </Animated.View>
          ))}
        </View>
      </View>
      <Title size={32}>{t.inviteTitle}</Title>
      <Body style={{ marginTop: 10 }}>{t.inviteBody}</Body>
      <View style={styles.link}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.url}>{inviteUrl.replace(/^https?:\/\//, '')}</Text>
        <Touch
          style={styles.copy}
          onPress={async () => {
            await Clipboard.setStringAsync(inviteUrl);
            haptic.success();
            toastDone(t.linkCopied);
          }}>
          <Text maxFontSizeMultiplier={1.3} style={styles.url}>{t.copy}</Text>
        </Touch>
      </View>
      <View style={{ gap: 9 }}>
        <Button
          icon="whatsapp" background={targetColors.whatsapp.background} color={targetColors.whatsapp.text} label={t.inviteWhatsApp}
          onPress={() => Linking.openURL(`whatsapp://send?text=${encodeURIComponent(inviteUrl)}`).catch(() => toast(t.appMissing.whatsapp))}
        />
        <Button tone="secondary" label={t.inviteOther} onPress={() => Share.share({ message: inviteUrl }).catch(() => {})} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 60, borderRadius: 30, paddingLeft: 20, paddingRight: 8, marginTop: 20, marginBottom: 24, backgroundColor: colors.surface2, flexDirection: 'row', alignItems: 'center', gap: 10 },
  url: { color: colors.text, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  copy: { marginLeft: 'auto', minHeight: 44, borderRadius: 22, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: colors.surface3 },
});
