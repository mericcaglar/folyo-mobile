import { useAudioPlayer } from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { usePublicPack } from '@/features/discover/api';
import { setResult, startDraft } from '@/features/draft/store';
import { chatShare } from '@/modules/chat-share';
import { deleteStickerFile, downloadSticker, stickerUri } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { saveToPhotos } from '@/shared/save-image';
import { useSettings } from '@/shared/settings';
import { colors, continuous } from '@/shared/theme';
import { Icon, type IconName } from '@/shared/ui/icon';
import { Button } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { type Shown, StickerCarousel } from './sticker-carousel';
import { isOwn, usePacks } from './store';

/** Tek sticker'a yakından bakma: Keşfet'teki pakette ya da telefondakinde. */
export function StickerSheet() {
  const t = useStrings();
  const { sticker: first, packId, remote } = useLocalSearchParams<{ sticker: string; packId?: string; remote?: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === packId));
  const removeSticker = usePacks((s) => s.removeSticker);
  const shared = usePublicPack(remote ?? '', Boolean(remote)).data;
  const { autoplaySound } = useSettings();
  const [busy, setBusy] = useState(false);
  const [stickerId, setStickerId] = useState(first);

  const local = pack?.stickers.find((s) => s.id === stickerId);
  const far = shared?.stickers.find((s) => s.id === stickerId);
  const uri = local ? stickerUri(local.file) : far?.url;
  const sound = local?.sound ? stickerUri(local.sound) : (far?.audioUrl ?? null);
  const player = useAudioPlayer(sound);
  useEffect(() => {
    if (sound && autoplaySound) player.play();
  }, [player, sound, autoplaySound]);

  function play() {
    player.seekTo(0);
    player.play();
  }

  async function run(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } catch (error) {
      console.warn('Sticker işlemi olmadı', error);
      toast(t.actionFailed);
    } finally {
      setBusy(false);
    }
  }

  /** Uzaktaki sticker'ı iş bitene kadar telefona indirir. */
  async function withFile(work: (uri: string) => Promise<void>) {
    if (local) return work(stickerUri(local.file));
    const file = await downloadSticker(far!.url, 'webp');
    try {
      await work(stickerUri(file));
    } finally {
      deleteStickerFile(file);
    }
  }

  const save = () => run(() => withFile(async (file) => {
    const saved = await saveToPhotos(file);
    if (saved) haptic.success();
    toast(saved ? t.savedToPhotos : t.photosBlocked);
  }));
  const send = () => run(() => withFile((file) => chatShare.shareImages([file])));
  const keep = () => run(async () => {
    const file = await downloadSticker(far!.url, 'webp');
    startDraft({ color: shared?.color ?? undefined });
    setResult(file, { ai: shared?.aiGenerated });
    router.replace('/pack/choose');
  });

  if (!uri) return null;
  const items: Shown[] = pack
    ? pack.stickers.map((s) => ({ id: s.id, uri: stickerUri(s.file), label: s.emojis.join(' ') }))
    : (shared?.stickers ?? []).map((s) => ({ id: s.id, uri: s.url, label: s.label ?? s.emojis.join(' ') }));
  const animated = local?.animated ?? far?.animated ?? false;
  const tiles: { icon: IconName; label: string; press: () => void }[] = [
    // Hareketli sticker durağan pakete giremez; paketi bütün olarak almak gerekir.
    ...(far && !animated ? [{ icon: 'plus' as const, label: t.toMyPack, press: keep }] : []),
    ...(animated ? [] : [{ icon: 'download' as const, label: t.savePhoto, press: save }]),
    ...(far ? [{ icon: 'flag' as const, label: t.reportShort, press: () => router.replace({ pathname: '/report', params: { type: 'pack', id: remote!, ownerId: shared!.owner.id, username: shared!.owner.username ?? '' } }) }] : []),
    ...(local && pack && isOwn(pack) ? [{ icon: 'trash' as const, label: t.remove, press: () => {
      router.back();
      removeSticker(pack.id, local.id);
    } }] : []),
  ];
  return (
    <SheetBody>
      <View style={styles.stage}>
        <StickerCarousel items={items} current={stickerId} onChange={setStickerId} />
        {sound && (
          <Touch onPress={play} style={styles.sound}>
            <Icon name="sound" size={17} />
            <Text maxFontSizeMultiplier={1.3} style={styles.soundText}>{t.withSound}</Text>
          </Touch>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {tiles.map(({ icon, label: title, press }) => (
          <Touch key={title} disabled={busy} onPress={press} style={[styles.tile, continuous]}>
            <Icon name={icon} size={22} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.tileText}>{title}</Text>
          </Touch>
        ))}
      </View>
      {local && pack && <Button tone="secondary" icon="play" label={t.shareAsVideo} disabled={busy} onPress={() => router.replace({ pathname: '/clip', params: { packId: pack.id, sticker: local.id } })} style={{ marginTop: 8 }} />}
      {!animated && <Button label={t.sendOne} disabled={busy} onPress={send} style={{ marginTop: local ? 0 : 8 }} />}
    </SheetBody>
  );
}

const styles = StyleSheet.create({
  stage: { height: 280, justifyContent: 'center' },
  sound: { position: 'absolute', right: 0, top: 0, minHeight: 44, borderRadius: 22, paddingHorizontal: 15, backgroundColor: colors.surface3, flexDirection: 'row', alignItems: 'center', gap: 6 },
  soundText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  tile: { flex: 1, minHeight: 72, borderRadius: 22, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6 },
  tileText: { color: colors.text, fontSize: 13, fontWeight: '600' },
});
