import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, type VideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/shared/haptics';
import { useLanguage, useStrings } from '@/shared/i18n';
import { releaseSound } from '@/shared/sound';
import { colors, continuous, gutter } from '@/shared/theme';
import { Body, Button, IconButton, TopBar } from '@/shared/ui/primitives';
import { Rows, SwitchRow } from '@/shared/ui/rows';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { type PickedVideo, startVideoDraft, thumbnails } from './make';
import { clipLength, lastStart, startAt, windowWidth } from './trim';

const STRIP = 64;

const seek = (player: VideoPlayer, seconds: number) => {
  player.currentTime = seconds;
};
const mute = (player: VideoPlayer, on: boolean) => {
  player.muted = on;
};

function Strip({ video, start, onChange }: { video: PickedVideo; start: number; onChange: (start: number) => void }) {
  const t = useStrings();
  const [frames, setFrames] = useState<string[]>([]);
  const strip = useWindowDimensions().width - gutter * 2;
  const { duration } = video;
  const width = windowWidth(strip, duration);
  const x = useSharedValue(0);
  const from = useSharedValue(0);
  const second = useSharedValue(0);

  useEffect(() => {
    let live = true;
    // Şerit süs; gelmezse pencere yine çalışır.
    thumbnails(video).then((uris) => live && setFrames(uris), (error) => console.warn('Video şeridi çizilemedi', error));
    return () => {
      live = false;
    };
  }, [video]);

  const place = (next: number) => {
    const clamped = Math.min(Math.max(0, next), lastStart(duration));
    x.set(lastStart(duration) ? (clamped / lastStart(duration)) * (strip - width) : 0);
    onChange(clamped);
  };
  const drag = Gesture.Pan()
    .onBegin(() => from.set(x.get()))
    .onUpdate((event) => {
      x.set(Math.min(Math.max(0, from.get() + event.translationX), strip - width));
      const now = Math.floor(startAt(x.get(), strip, width, duration));
      if (now === second.get()) return;
      second.set(now);
      scheduleOnRN(haptic.select);
    })
    .onEnd(() => scheduleOnRN(onChange, startAt(x.get(), strip, width, duration)));
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <GestureDetector gesture={drag}>
      <View
        accessible accessibilityRole="adjustable" accessibilityLabel={t.videoStart} accessibilityValue={{ text: t.videoFrom(start.toFixed(1)) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => place(start + (nativeEvent.actionName === 'increment' ? 1 : -1))}
        style={{ height: STRIP + 8, justifyContent: 'center' }}>
        <View style={[styles.strip, continuous]}>
          {frames.map((uri, i) => <Image key={i} source={{ uri }} contentFit="cover" style={{ flex: 1 }} />)}
        </View>
        <Animated.View style={[styles.window, continuous, { width }, moved]}>
          <View style={styles.grip} /><View style={styles.grip} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

export function TrimScreen() {
  const t = useStrings();
  const language = useLanguage();
  const params = useLocalSearchParams<{ uri: string; duration: string }>();
  const [video] = useState<PickedVideo>(() => ({ uri: params.uri, duration: Number(params.duration) }));
  const length = clipLength(video.duration);
  const [start, setStart] = useState(0);
  const [sound, setSound] = useState(true);
  const [cut, setCut] = useState(false);
  const [busy, setBusy] = useState(false);
  const player = useVideoPlayer(video.uri, (p) => {
    p.loop = true;
    p.timeUpdateEventInterval = 0.1;
    // Arkada çalan müzik durmaz, yalnız ses açıkken kısılır.
    p.audioMixingMode = 'duckOthers';
  });
  // Düzenleyici üstüne açılınca bu ekran altta kalır; sesi orada sürmesin.
  useFocusEffect(useCallback(() => {
    player.play();
    return () => {
      player.pause();
      releaseSound();
    };
  }, [player]));
  const seconds = (value: number) => value.toLocaleString(language, { maximumFractionDigits: 1 });

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (currentTime >= start + length || currentTime < start - 0.5) seek(player, start);
  });

  function choose(next: number) {
    setStart(next);
    seek(player, next);
  }

  async function next() {
    setBusy(true);
    player.pause();
    try {
      const { silent } = await startVideoDraft(video, start, { cut, sound });
      if (silent) toast(t.videoNoSound);
      router.push('/editor');
    } catch (error) {
      const code = (error as { code?: string }).code;
      console.warn('Video hazırlanamadı', error);
      haptic.warning();
      toast(code === 'ERR_NO_SUBJECT' ? t.videoNoSubject : code === 'ERR_CUTOUT_UNAVAILABLE' ? t.videoCutUnavailable : t.videoFailed);
      player.play();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <TopBar left={<IconButton name="back" label={t.back} disabled={busy} onPress={() => router.back()} />} title={t.videoTitle} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingVertical: 14 }}>
        <View style={[styles.stage, continuous]}>
          <VideoView player={player} nativeControls={false} contentFit="contain" style={StyleSheet.absoluteFill} />
          <View style={styles.badge}><Text maxFontSizeMultiplier={1.2} style={styles.badgeText}>{t.seconds(seconds(length))}</Text></View>
        </View>
        <View style={{ marginTop: 14 }} pointerEvents={busy ? 'none' : 'auto'}><Strip video={video} start={start} onChange={choose} /></View>
        <Body style={{ textAlign: 'center', marginTop: 4, marginBottom: 14 }}>{t.videoFrom(seconds(start))}</Body>
        <Rows>
          <SwitchRow icon="sound" title={t.keepSound} detail={t.keepSoundBody} value={sound} onChange={(on) => {
            setSound(on);
            mute(player, !on);
          }} />
          <SwitchRow icon="auto" title={t.removeBackground} value={cut} onChange={setCut} />
        </Rows>
      </ScrollView>
      <Button label={busy ? t.videoPreparing : t.next} disabled={busy} onPress={next} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, minHeight: 240, borderRadius: 34, overflow: 'hidden', backgroundColor: colors.surface2 },
  badge: { position: 'absolute', left: 14, top: 14, borderRadius: 9, paddingHorizontal: 11, paddingVertical: 5, backgroundColor: colors.text },
  badgeText: { color: colors.background, fontSize: 13, fontWeight: '800' },
  strip: { height: STRIP, borderRadius: 14, overflow: 'hidden', flexDirection: 'row', backgroundColor: colors.surface2, opacity: 0.55 },
  window: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 16, borderWidth: 4, borderColor: colors.text, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  grip: { width: 3, height: 22, borderRadius: 2, backgroundColor: colors.text },
});
