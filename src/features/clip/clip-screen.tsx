import { Canvas, Group } from '@shopify/react-native-skia';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, useIsFocused } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useIsPlus } from '@/features/plus/use-plus';
import { type Fonts, loadFonts } from '@/features/editor/assets';
import { type Sticker, usePacks } from '@/features/packs/store';
import { stickerUri } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { saveVideoToPhotos } from '@/shared/save-image';
import { colors, continuous, gutter, hologram, mix } from '@/shared/theme';
import { IconButton, TopBar } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';
import { Carousel } from '@/shared/ui/carousel';
import { Icon } from '@/shared/ui/icon';
import { Screen } from '@/shared/ui/screen';
import { StickerArt } from '@/shared/ui/sticker-art';
import { toast, toastDone } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { CLIP_SIZE, ClipArt, type Frame, makeClip, readFrames } from './make-clip';
import { useMarkPass } from './mark-pass';

function Preview({ frames, framed, color, fonts, mark, scale }: { frames: Frame[]; framed?: boolean; color: string; fonts: Fonts; mark: string | null; scale: number }) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const [tick, setTick] = useState(0);
  const moving = frames.length > 1;
  const pace = moving ? frames[0].durationMs : 66;
  useEffect(() => {
    if (still || !focused) return;
    const timer = setInterval(() => setTick((n) => n + 1), pace);
    return () => clearInterval(timer);
  }, [still, focused, pace]);
  return (
    <View style={[continuous, { width: CLIP_SIZE.width * scale, height: CLIP_SIZE.height * scale, borderRadius: 30, overflow: 'hidden' }]}>
      <Canvas style={{ flex: 1 }}>
        <Group transform={[{ scale }]}>
          <ClipArt image={frames[tick % frames.length].image} framed={framed} color={color} fonts={fonts} mark={mark} turn={moving ? 0 : (tick % 30) / 30} />
        </Group>
      </Canvas>
    </View>
  );
}

export function ClipScreen() {
  const t = useStrings();
  const { packId, sticker: first } = useLocalSearchParams<{ packId: string; sticker?: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === packId));
  const [chosen, setChosen] = useState(first ?? pack?.stickers[0]?.id);
  const sticker = pack?.stickers.find((s) => s.id === chosen);
  const [loaded, setLoaded] = useState<{ sticker: Sticker; frames: Frame[]; fonts: Fonts } | null>(null);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [progress, setProgress] = useState<number | null>(null);
  const plus = useIsPlus();
  const { free, spend } = useMarkPass();
  const mark = plus || free ? null : t.madeWithFolyo;
  const busy = progress !== null;

  useEffect(() => {
    if (!sticker) return;
    let live = true;
    Promise.all([readFrames(sticker), loadFonts()]).then(
      ([frames, fonts]) => live && setLoaded({ sticker, frames, fonts }),
      (error) => {
        console.warn('Sticker videoya hazırlanamadı', error);
        if (live) toast(t.actionFailed);
      },
    );
    return () => {
      live = false;
    };
  }, [sticker, t]);

  const ready = loaded && loaded.sticker.id === chosen ? loaded : null;
  const scale = Math.min(area.width / CLIP_SIZE.width, area.height / CLIP_SIZE.height);

  async function make(then: (uri: string) => Promise<void>) {
    if (!ready || !pack || busy) return;
    setProgress(0);
    try {
      const uri = await makeClip(ready.sticker, ready.frames, pack.color, ready.fonts, mark, setProgress);
      await then(uri);
      if (free) spend();
    } catch (error) {
      console.warn('Video yapılamadı', error);
      toast(t.actionFailed);
    } finally {
      setProgress(null);
    }
  }
  const save = () => make(async (uri) => {
    const saved = await saveVideoToPhotos(uri);
    if (!saved) return toast(t.photosBlocked);
    haptic.success();
    toastDone(t.savedToPhotos);
  });
  const share = () => make((uri) => Sharing.shareAsync(uri, { mimeType: 'video/mp4', UTI: 'public.mpeg-4' }));

  return (
    <Screen>
      <TopBar left={<IconButton name="close" label={t.close} disabled={busy} onPress={() => router.back()} />} title={t.shareAsVideo} />
      <View style={styles.stage} onLayout={(event) => setArea(event.nativeEvent.layout)}>
        {pack && scale > 0 ? (
          <Carousel
            items={pack.stickers} keyOf={(item) => item.id} index={pack.stickers.findIndex((item) => item.id === chosen)} step={CLIP_SIZE.width * scale + 10} width={area.width} disabled={busy}
            onChange={(i) => setChosen(pack.stickers[i].id)}
            render={(item) => (ready && item.id === ready.sticker.id
              ? <Preview frames={ready.frames} framed={ready.sticker.animated} color={pack.color} fonts={ready.fonts} mark={mark} scale={scale} />
              : (
                <View style={[styles.idle, continuous, { width: CLIP_SIZE.width * scale, height: CLIP_SIZE.height * scale, backgroundColor: pack.color }]}>
                  <StickerArt uri={stickerUri(item.file)} framed={item.animated} still size={CLIP_SIZE.width * scale * 0.92} />
                </View>
              ))}
          />
        ) : <ActivityIndicator color={colors.textSecondary} />}
      </View>
      {pack && (
        <FlatList
          horizontal data={pack.stickers} keyExtractor={(s) => s.id} showsHorizontalScrollIndicator={false} style={styles.list} contentContainerStyle={{ paddingHorizontal: gutter, gap: 10 }}
          renderItem={({ item }) => (
            <Touch
              feedback="select" disabled={busy} accessibilityRole="radio" accessibilityLabel={item.emojis.join(' ')} accessibilityState={{ checked: item.id === chosen }} onPress={() => setChosen(item.id)}
              style={[styles.pick, continuous, { backgroundColor: mix(pack.color, '#000000', 0.35), borderColor: item.id === chosen ? colors.text : 'transparent' }]}>
              <StickerArt uri={stickerUri(item.file)} framed={item.animated} still size={48} />
            </Touch>
          )}
        />
      )}
      {mark && (
        <View style={{ marginBottom: 14 }}>
          <Rows>
            <Row
              title={t.markRow} onPress={() => router.push('/clip/mark')}
              right={<LinearGradient colors={hologram} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.plus}><Text style={styles.plusText}>+</Text></LinearGradient>}
            />
          </Rows>
        </View>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 28 }}>
        {([['download', t.savePhoto, colors.surface3, colors.text, save], ['share', busy ? `%${Math.round(progress * 100)}` : t.share, colors.text, colors.background, share]] as const).map(([icon, label, background, ink, press]) => (
          <Touch key={icon} disabled={!ready || busy} onPress={press} style={{ width: 76, alignItems: 'center', gap: 7, opacity: ready && !busy ? 1 : 0.5 }}>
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
  idle: { borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  label: { color: colors.text, fontSize: 13, fontWeight: '600' },
  list: { flexGrow: 0, marginHorizontal: -gutter, marginBottom: 14 },
  pick: { width: 60, height: 60, borderRadius: 21, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  plus: { borderRadius: 9, paddingHorizontal: 11, paddingVertical: 4 },
  plusText: { color: colors.background, fontSize: 14, fontWeight: '800' },
});
