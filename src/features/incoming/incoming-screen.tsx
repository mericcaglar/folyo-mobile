import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { setResult, startDraft } from '@/features/draft/store';
import { PackRow } from '@/features/packs/pack-row';
import { saveStickers } from '@/features/packs/save-sticker';
import { FREE_PACKS, isOwn, newSticker, type Sticker, usePacks } from '@/features/packs/store';
import { countSticker } from '@/features/plus/prompts';
import { useIsPlus } from '@/features/plus/use-plus';
import { deleteStickerFile } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { appear } from '@/shared/motion';
import { colors, continuous, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Icon } from '@/shared/ui/icon';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { type CutPhoto, plainSticker } from './receive';
import { leave, useIncoming } from './use-incoming';

const COLOR = '#7A5CFF';

export function IncomingScreen() {
  const t = useStrings();
  const { total, cuts, ready } = useIncoming();
  return (
    <Screen>
      <Glow color={COLOR} opacity={0.4} />
      <TopBar left={<IconButton name="close" label={t.close} onPress={leave} />} />
      {!ready ? (
        <View style={styles.center} accessibilityLiveRegion="polite">
          <Character id="kedi" face="saskin" size={150} />
          <Title size={26} style={{ textAlign: 'center' }}>{total > 1 ? t.cuttingMany(cuts.length, total) : t.cutHints.cutting}</Title>
        </View>
      ) : total > 1 ? <Many cuts={cuts} /> : <One cut={cuts[0]} />}
    </Screen>
  );
}

function One({ cut }: { cut: CutPhoto }) {
  const t = useStrings();
  const { width, height } = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  const side = Math.min(width - gutter * 4, height * 0.4);

  const decorate = () => {
    startDraft({ cutout: cut.cutout });
    router.replace('/editor');
  };
  const plain = async () => {
    setBusy(true);
    try {
      startDraft();
      setResult(await plainSticker(cut.cutout!));
      router.push('/pack/choose');
    } catch (error) {
      console.warn('Sticker kaydedilemedi', error);
      haptic.error();
      toast(t.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <View style={styles.center}>
        <Animated.View entering={appear()}>
          <Image source={{ uri: cut.cutout!.uri }} contentFit="contain" style={{ width: side, height: side }} accessibilityLabel={t.incomingCut} />
        </Animated.View>
        <Title size={28} style={{ textAlign: 'center' }}>{t.incomingCut}</Title>
      </View>
      <Button label={t.decorate} disabled={busy} onPress={decorate} />
      <Button tone="plain" label={t.addPlain} disabled={busy} onPress={plain} />
    </>
  );
}

function Many({ cuts }: { cuts: CutPhoto[] }) {
  const t = useStrings();
  const { width } = useWindowDimensions();
  const plus = useIsPlus();
  const allPacks = usePacks((s) => s.packs);
  const own = allPacks.filter(isOwn);
  const [out, setOut] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const chosen = cuts.filter((cut) => !out.includes(cut.photo.uri));
  const side = (width - gutter * 2 - 24) / 3;

  const toggle = (uri: string) => setOut((all) => (all.includes(uri) ? all.filter((x) => x !== uri) : [...all, uri]));

  const save = async (packId: string | null) => {
    if (!packId && !plus && own.length >= FREE_PACKS) return router.push('/pack/limit');
    setSaving(true);
    const stickers: Sticker[] = [];
    try {
      // Telegram her sticker için en az bir emoji ister; kişi sonra değiştirebilir.
      for (const cut of chosen) stickers.push(newSticker(await plainSticker(cut.cutout!), ['😂']));
      const id = await saveStickers(stickers, packId ? { packId } : { name: t.packDefault, color: COLOR });
      stickers.forEach(countSticker);
      router.dismissTo('/packs');
      router.push({ pathname: '/pack/ready', params: { id } });
    } catch (error) {
      console.warn('Sticker’lar kaydedilemedi', error);
      stickers.forEach((s) => deleteStickerFile(s.file));
      haptic.error();
      toast(t.saveFailed);
      setSaving(false);
    }
  };

  if (picking) {
    return (
      <>
        <Title size={28}>{t.whichPack}</Title>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 16 }}>
          {own.map((pack) => <PackRow key={pack.id} pack={pack} selected={false} adding={chosen.length} onPress={() => !saving && save(pack.id)} />)}
        </ScrollView>
        <Button tone="plain" label={t.back} disabled={saving} onPress={() => setPicking(false)} />
      </>
    );
  }
  return (
    <>
      <Title size={28}>{t.cutMany(cuts.length)}</Title>
      <Body style={{ marginTop: 6 }}>{t.cutManyBody}</Body>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.grid}>
        {cuts.map((cut, i) => {
          const on = !out.includes(cut.photo.uri);
          return (
            <Touch
              key={cut.photo.uri} feedback="select" disabled={saving} onPress={() => toggle(cut.photo.uri)}
              accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={t.stickerNumber(i + 1)}
              style={[styles.cell, continuous, { width: side, height: side }, on && { borderColor: colors.text }]}>
              <Image source={{ uri: cut.cutout!.uri }} contentFit="contain" style={{ flex: 1, alignSelf: 'stretch', opacity: on ? 1 : 0.3 }} />
              {on && <View style={styles.check}><Icon name="check" size={13} weight={3.4} color={colors.background} /></View>}
            </Touch>
          );
        })}
      </ScrollView>
      <Button label={t.makePackOf(chosen.length)} disabled={!chosen.length || saving} onPress={() => save(null)} />
      {own.length > 0 && <Button tone="plain" label={t.toExisting} disabled={!chosen.length || saving} onPress={() => setPicking(true)} />}
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingVertical: 20 },
  cell: { borderRadius: 24, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.surface, padding: 8 },
  check: { position: 'absolute', right: 6, top: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
});
