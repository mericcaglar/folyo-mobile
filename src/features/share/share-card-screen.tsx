import { Canvas, Group, type SkImage } from '@shopify/react-native-skia';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';

import { usePublicPack } from '@/features/discover/api';
import { type Fonts, loadFonts, loadPicture } from '@/features/editor/assets';
import { usePacks } from '@/features/packs/store';
import { useMe } from '@/features/people/api';
import { useOwnPack } from '@/features/publish/publish';
import { stickerUri } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { packUrl } from '@/shared/links';
import { saveToPhotos } from '@/shared/save-image';
import { FOILS, foilFor } from '@/shared/foils';
import { colors, continuous, hologram, gutter } from '@/shared/theme';
import { Carousel } from '@/shared/ui/carousel';
import { Icon, type IconName } from '@/shared/ui/icon';
import { IconButton, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast, toastDone } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { CARD, CARD_STYLES, CardArt, type CardContent, type CardPicture, type CardStyle, exportCard } from './card-art';

type Source = { title: string; color: string; username: string | null; pictures: { uri: string; moves?: boolean }[]; url: string | null };
const PICTURES = 9;

/** Telefondaki paket ya da Keşfet'teki paket; bağlantı yalnız yayındaysa vardır. */
function useSource(): Source | null {
  const { id, remote } = useLocalSearchParams<{ id: string; remote?: string }>();
  const me = useMe().data;
  const local = usePacks((s) => s.packs.find((p) => p.id === id));
  const own = useOwnPack(local?.published?.id).data;
  const shared = usePublicPack(remote ?? '', Boolean(remote)).data;
  if (remote) {
    return shared ? { title: shared.title, color: shared.color ?? '#7A5CFF', username: shared.owner.username, pictures: shared.stickers.map((s) => ({ uri: s.url, moves: s.animated })), url: shared.shareUrl } : null;
  }
  if (!local) return null;
  return {
    title: local.name, color: local.color, username: local.from ? local.from.username : (me?.username ?? null), pictures: local.stickers.map((s) => ({ uri: stickerUri(s.file), moves: s.animated })),
    url: local.from ? packUrl(local.from.packId) : own?.status === 'published' ? packUrl(own.id) : null,
  };
}

export function ShareCardScreen() {
  const t = useStrings();
  const source = useSource();
  const [style, setStyle] = useState<CardStyle>('color');
  const [assets, setAssets] = useState<{ fonts: Fonts; images: CardPicture[]; foil: SkImage | null } | null>(null);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [busy, setBusy] = useState(false);
  const color = source?.color;
  const wanted = source && JSON.stringify(source.pictures.slice(0, PICTURES));

  useEffect(() => {
    if (!wanted || !color) return;
    let live = true;
    Promise.all([loadFonts(), Promise.all((JSON.parse(wanted) as Source['pictures']).map(async ({ uri, moves }) => ({ image: await loadPicture(uri).catch(() => null), framed: moves }))), loadPicture(FOILS[foilFor(color)].whole).catch(() => null)]).then(
      ([fonts, images, foil]) => live && setAssets({ fonts, images: images.flatMap(({ image, framed }) => (image ? [{ image, framed }] : [])), foil }),
      () => live && toast(t.actionFailed),
    );
    return () => {
      live = false;
    };
  }, [wanted, color, t]);

  const content: CardContent | null = source && assets && { title: source.title, color: source.color, username: source.username, images: assets.images, foil: assets.foil };
  const scale = Math.min(area.width / CARD.width, area.height / CARD.height);
  const url = source?.url;

  async function run(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } catch (error) {
      console.warn('Kart paylaşılamadı', error);
      toast(t.actionFailed);
    } finally {
      setBusy(false);
    }
  }
  const draw = () => exportCard(style, content!, assets!.fonts);

  const actions: { icon: IconName; label: string; background: string; ink?: string; press: () => void; link?: boolean }[] = [
    { icon: 'whatsapp', label: t.chatApps.whatsapp, background: '#25D366', ink: '#06240F', link: true, press: () => Linking.openURL(`whatsapp://send?text=${encodeURIComponent(url ?? '')}`).catch(() => toast(t.appMissing.whatsapp)) },
    { icon: 'link', label: t.link, background: colors.surface3, link: true, press: () => run(async () => {
      await Clipboard.setStringAsync(url ?? '');
      haptic.success();
      toastDone(t.linkCopied);
    }) },
    { icon: 'download', label: t.savePhoto, background: colors.surface3, press: () => run(async () => {
      const saved = await saveToPhotos(await draw());
      if (!saved) return toast(t.photosBlocked);
      haptic.success();
      toastDone(t.savedToPhotos);
    }) },
    { icon: 'more', label: t.moreApps, background: colors.surface3, press: () => run(async () => Sharing.shareAsync(await draw(), { mimeType: 'image/png', UTI: 'public.png' })) },
  ];

  return (
    <Screen>
      <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} title={t.share} />
      <View style={styles.stage} onLayout={(event) => setArea(event.nativeEvent.layout)}>
        {content && scale > 0 ? (
          <Carousel
            items={CARD_STYLES} keyOf={(id) => id} index={CARD_STYLES.indexOf(style)} step={CARD.width * scale + 10} width={area.width} disabled={busy}
            onChange={(i) => setStyle(CARD_STYLES[i])}
            render={(id) => (
              <View accessible accessibilityRole="image" accessibilityLabel={`${content.title}, ${t.cardStyles[id]}`} style={[styles.card, continuous, { width: CARD.width * scale, height: CARD.height * scale }]}>
                <Canvas style={{ flex: 1 }}><Group transform={[{ scale }]}><CardArt style={id} content={content} fonts={assets!.fonts} /></Group></Canvas>
              </View>
            )}
          />
        ) : <ActivityIndicator color={colors.textSecondary} />}
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel={t.cardStyle} style={styles.styles}>
        {CARD_STYLES.map((id) => (
          <Touch
            key={id} feedback="select" accessibilityRole="radio" accessibilityLabel={t.cardStyles[id]} accessibilityState={{ checked: id === style }} onPress={() => setStyle(id)}
            style={[styles.style, id === style && { borderColor: colors.text }]}>
            {id === 'hologram'
              ? <LinearGradient colors={hologram} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dot} />
              : <View style={[styles.dot, { backgroundColor: id === 'white' ? '#F5F5F7' : (source?.color ?? colors.surface3) }]} />}
          </Touch>
        ))}
      </View>
      <View style={styles.actions}>
        {actions.filter((action) => url || !action.link).map(({ icon, label, background, ink, press }) => (
          <Touch key={label} disabled={busy || !content} onPress={press} style={[styles.action, { opacity: content ? 1 : 0.4 }]}>
            <View style={[styles.circle, { backgroundColor: background }]}><Icon name={icon} size={26} color={ink} /></View>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.label}>{label}</Text>
          </Touch>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', marginVertical: 12, marginHorizontal: -gutter },
  card: { borderRadius: 30, overflow: 'hidden' },
  styles: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  style: { width: 48, height: 48, borderRadius: 24, borderWidth: 3, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  dot: { width: 34, height: 34, borderRadius: 17 },
  actions: { flexDirection: 'row', marginTop: 20 },
  action: { flex: 1, alignItems: 'center', gap: 7 },
  circle: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  label: { color: colors.text, fontSize: 13, fontWeight: '600' },
});
