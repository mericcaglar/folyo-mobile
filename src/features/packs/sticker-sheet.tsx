import { useAudioPlayer } from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { knownSticker, recordStickerTake, usePublicPack } from '@/features/discover/api';
import { LoadState } from '@/features/discover/load-state';
import { takeSticker } from '@/features/discover/take-pack';
import { setResult, startDraft } from '@/features/draft/store';
import { useMe } from '@/features/people/api';
import { chatShare } from '@/modules/chat-share';
import { errorCode } from '@/shared/api/errors';
import { deleteStickerFile, downloadSticker, stickerUri } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { saveToPhotos } from '@/shared/save-image';
import { useSettings } from '@/shared/settings';
import { colors, continuous } from '@/shared/theme';
import { Empty } from '@/shared/ui/empty';
import { Icon, type IconName } from '@/shared/ui/icon';
import { Button } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toast, toastDone } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { type Shown, StickerCarousel } from './sticker-carousel';
import { toastAdded } from './added-toast';
import { roomForTaken, usePackLimits } from './limits';
import { canEdit, isOwn, MIN_STICKERS, type Sticker, usePacks } from './store';

/** Tek sticker'a yakından bakma: Keşfet'teki pakette ya da telefondakinde. */
export function StickerSheet() {
  const t = useStrings();
  // `alone`: paketin içinden değil tek başına açıldı; yanındakiler gezilmez.
  const { sticker: first, packId, remote, alone } = useLocalSearchParams<{ sticker: string; packId?: string; remote?: string; alone?: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === packId));
  const removeSticker = usePacks((s) => s.removeSticker);
  const pub = usePublicPack(remote ?? '', Boolean(remote));
  const shared = pub.data;
  const [known] = useState(() => (alone ? knownSticker(first) : undefined));
  const { autoplaySound } = useSettings();
  const { data: me } = useMe();
  const { takenPerPack } = usePackLimits();
  const [busy, setBusy] = useState(false);
  const [stickerId, setStickerId] = useState(first);

  const local = pack?.stickers.find((s) => s.id === stickerId);
  const far = shared?.stickers.find((s) => s.id === stickerId) ?? known;
  const owner = shared?.owner ?? known?.owner;
  const inPack = shared ? !shared.single : known && !known.single;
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
    if (!saved) return toast(t.photosBlocked);
    haptic.success();
    toastDone(t.savedToPhotos);
  }));
  const send = () => run(() => withFile((file) => chatShare.shareImages([file])));
  /** Yeri olan tek paket varsa doğrudan ona girer; birden çoksa ya da hiç yoksa paket ekranı açılır. */
  const take = () => run(async () => {
    const { packs, addSticker } = usePacks.getState();
    const already = packs.find((p) => isOwn(p) && p.stickers.some((s) => s.origin === far!.id));
    if (already) return toast(t.alreadyInPack(already.name));
    const sticker: Sticker = { ...(await takeSticker(far!)), ai: shared?.aiGenerated, origin: far!.id };
    recordStickerTake(far!.id);
    const open = roomForTaken(packs, takenPerPack);
    if (open.length === 1 && sticker.emojis.length) {
      addSticker(open[0].id, sticker);
      router.back();
      return toastAdded(open[0].id, t);
    }
    const { file, emojis, animated: moves, sound: voice, ai, origin } = sticker;
    startDraft({ color: shared?.color ?? undefined });
    setResult(file, { animated: moves, sound: voice, ai, origin, emojis: emojis.length ? emojis : undefined });
    router.replace('/pack/choose');
  });

  if (!uri) {
    return remote ? (
      <SheetBody>
        <View style={styles.stage}>
          {errorCode(pub.error) === 'pack_not_found' || shared
            ? <Empty character="hayalet" face="saskin" size={150} titleSize={22} title={t.packGone} />
            : <LoadState error={pub.error} retry={pub.refetch} />}
        </View>
      </SheetBody>
    ) : null;
  }
  const items: Shown[] = pack
    ? pack.stickers.map((s) => ({ id: s.id, uri: stickerUri(s.file), label: s.emojis.join(' ') }))
    : (alone ? [far!] : shared?.stickers ?? []).map((s) => ({ id: s.id, uri: s.url, label: s.label ?? s.emojis.join(' ') }));
  const animated = local?.animated ?? far?.animated ?? false;
  const tiles: { icon: IconName; label: string; press: () => void; feedback?: 'warning' }[] = [
    ...(animated ? [] : [{ icon: 'download' as const, label: t.savePhoto, press: save }]),
    ...(local && pack && canEdit(pack) && !local.origin ? [{
      icon: 'globe' as const, label: local.published ? t.discoverStatus : t.shareSingle,
      press: () => router.replace({ pathname: '/publish/[id]', params: { id: pack.id, sticker: local.id } }),
    }] : []),
    ...(local && pack && canEdit(pack) ? [{ icon: 'trash' as const, label: t.remove, feedback: pack.stickers.length === MIN_STICKERS ? 'warning' as const : undefined, press: () => {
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
      {far && owner && (
        <View style={styles.owner}>
          {owner.username && (
            <Touch accessibilityRole="link" onPress={() => router.replace({ pathname: '/u/[username]', params: { username: owner.username! } })} style={styles.link}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.linkText}>@{owner.username}</Text>
            </Touch>
          )}
          {alone && inPack && (
            <Touch accessibilityRole="link" onPress={() => router.replace({ pathname: '/p/[id]', params: { id: remote! } })} style={styles.link}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.linkText}>{t.openPack}</Text>
              <Icon name="next" size={14} />
            </Touch>
          )}
          {owner.id !== me?.id && (
            <Touch
              onPress={() => router.replace({ pathname: '/report', params: { type: 'pack', id: remote!, ownerId: owner.id, username: owner.username ?? '' } })}
              style={[styles.link, { marginLeft: 'auto' }]}>
              <Icon name="flag" size={16} color={colors.textSecondary} />
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.linkText, { color: colors.textSecondary }]}>{t.reportShort}</Text>
            </Touch>
          )}
        </View>
      )}
      {tiles.length > 0 && <View style={{ flexDirection: 'row', gap: 8 }}>
        {tiles.map(({ icon, label: title, press, feedback }) => (
          <Touch key={title} feedback={feedback} disabled={busy} onPress={press} style={[styles.tile, continuous]}>
            <Icon name={icon} size={22} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.tileText}>{title}</Text>
          </Touch>
        ))}
      </View>}
      {local && pack && <Button tone="secondary" icon="play" label={t.shareAsVideo} disabled={busy} onPress={() => router.replace({ pathname: '/clip', params: { packId: pack.id, sticker: local.id } })} style={{ marginTop: 8 }} />}
      {far && <Button icon="plus" label={busy ? t.downloading : t.toMyPack} disabled={busy} onPress={take} style={{ marginTop: 8 }} />}
      {!animated && <Button tone={far ? 'secondary' : 'primary'} label={t.sendOne} disabled={busy} onPress={send} />}
    </SheetBody>
  );
}

const styles = StyleSheet.create({
  stage: { height: 280, justifyContent: 'center' },
  sound: { position: 'absolute', right: 0, top: 0, minHeight: 44, borderRadius: 22, paddingHorizontal: 15, backgroundColor: colors.surface3, flexDirection: 'row', alignItems: 'center', gap: 6 },
  soundText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  owner: { flexDirection: 'row', gap: 16 },
  link: { minHeight: 44, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkText: { color: colors.textSoft, fontSize: 15, fontWeight: '600' },
  tile: { flex: 1, minHeight: 72, borderRadius: 22, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6 },
  tileText: { color: colors.text, fontSize: 13, fontWeight: '600' },
});
