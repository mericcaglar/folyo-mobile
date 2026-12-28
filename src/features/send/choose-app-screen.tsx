import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { chatShare } from '@/modules/chat-share';
import { usePacks } from '@/features/packs/store';
import { stickerUri } from '@/shared/files';
import { useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Glow } from '@/shared/ui/glow';
import { Icon, type IconName } from '@/shared/ui/icon';
import { Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { lastTarget, rememberTarget } from './last-target';
import { stickersFor, type Target, targetColors, targetsFor } from './targets';

const ICONS: Record<Target, IconName> = { whatsapp: 'chat', telegram: 'telegram', imessage: 'chat', other: 'share' };
const PREVIEW = 9;

export function ChooseAppScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === id));
  const [targets] = useState(() => targetsFor(Platform.OS, chatShare.isInstalled));
  const [target, setTarget] = useState<Target>(() => {
    const last = lastTarget();
    return last && targets.includes(last) ? last : targets[0];
  });
  if (!pack) return null;

  const sounds = pack.stickers.filter((s) => s.sound).length;
  const describe = (option: Target) => {
    if (option === 'other') return t.otherBody;
    const sent = stickersFor(option, pack).length;
    if (option === 'whatsapp') return sounds ? t.stickersWithSound(sent, sounds) : t.stickers(sent);
    return sent < pack.stickers.length ? t.stillOnly(sent) : t.stickers(sent);
  };

  async function go() {
    const stickers = stickersFor(target, pack!);
    if (stickers.length === 0) return toast(t.nothingToSend);
    rememberTarget(target);
    if (target !== 'other') return router.push({ pathname: '/send/[target]', params: { target, id } });
    try {
      await chatShare.shareImages(stickers.map((s) => stickerUri(s.file)));
    } catch (error) {
      console.warn('Paylaşılamadı', error);
      toast(t.sendFailed);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 6 }}>
      <Glow color={pack.color} opacity={0.47} />
      <View style={{ paddingHorizontal: gutter }}>
        <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />
      </View>
      <View style={styles.stage}>
        <View style={{ transform: [{ rotate: '-4deg' }] }}>
          <FoilBag width={150} color={pack.color} title={pack.name} subtitle={t.stickers(pack.stickers.length)} image={{ uri: stickerUri(pack.stickers[0].file) }} />
        </View>
      </View>
      <View style={[styles.panel, continuous, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Title size={25} style={{ paddingHorizontal: 8 }}>{t.whereTo}</Title>
        <View style={styles.preview} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {pack.stickers.slice(0, PREVIEW).map((s) => {
            const out = target !== 'whatsapp' && s.animated;
            return (
              <View key={s.id} style={{ width: 34, height: 34 }}>
                <Image source={{ uri: stickerUri(s.file) }} contentFit="contain" style={{ flex: 1, opacity: out ? 0.22 : 1 }} />
                {(out || s.sound) && (
                  <View style={[styles.badge, { backgroundColor: out ? '#FF3B5C' : colors.background }]}>
                    <Icon name={out ? 'close' : 'sound'} size={11} weight={2.8} />
                  </View>
                )}
              </View>
            );
          })}
        </View>
        <View accessibilityRole="radiogroup" style={{ gap: 3, marginTop: 14, marginBottom: 16 }}>
          {targets.map((option) => {
            const selected = option === target;
            return (
              <Touch
                key={option}
                feedback="select"
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${t.chatApps[option]}, ${describe(option)}`}
                onPress={() => setTarget(option)}
                style={[styles.row, continuous, selected && { backgroundColor: colors.surface3 }]}>
                <View style={[styles.app, continuous, { backgroundColor: targetColors[option].background }]}>
                  <Icon name={ICONS[option]} size={27} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text maxFontSizeMultiplier={1.3} style={styles.name}>{t.chatApps[option]}</Text>
                  <Text maxFontSizeMultiplier={1.3} style={styles.detail}>{describe(option)}</Text>
                </View>
                <View style={[styles.radio, selected && { borderColor: colors.text, backgroundColor: colors.text }]}>
                  {selected && <Icon name="check" size={15} weight={3.4} color={colors.background} />}
                </View>
              </Touch>
            );
          })}
        </View>
        <Button label={t.addTo[target]} onPress={go} style={{ marginHorizontal: 6 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  panel: { borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: colors.surface, paddingTop: 24, paddingHorizontal: 14 },
  preview: { flexDirection: 'row', gap: 6, marginTop: 16, marginHorizontal: 8 },
  badge: { position: 'absolute', right: -2, bottom: -2, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  row: { minHeight: 68, borderRadius: 24, paddingVertical: 9, paddingLeft: 12, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 13 },
  app: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.text, fontSize: 17, fontWeight: '700' },
  detail: { color: colors.textSecondary, fontSize: 14 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#5A5A63', alignItems: 'center', justifyContent: 'center' },
});
