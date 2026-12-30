import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { LoadState } from '@/features/discover/load-state';
import { usePackLimits } from '@/features/packs/limits';
import { isOwn, MAX_STICKERS, MIN_STICKERS, usePacks } from '@/features/packs/store';
import { haptic } from '@/shared/haptics';
import { FOILS, foilFor } from '@/shared/foils';
import { problemText } from '@/shared/api/problem';
import { type Strings, useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Empty } from '@/shared/ui/empty';
import { Icon } from '@/shared/ui/icon';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { drawOneMore, isDrawing, type Job, useJob } from './api';
import { saveJob, styleColor } from './save';
import { Waiting } from './waiting';

const INSET = 8;
/** Sticker'lar elle yapıştırılmış gibi hafif eğik durur. */
const TURNS = [-6, 4, 5, 3, -4, 6, -5, 4];
const NEW = 'new';
/** Kurallar yüzünden değil, bizim yüzümüzden olmayanlar. */
const BROKEN = new Set(['generation_failed', 'timeout']);

function refusal(job: Job, t: Strings) {
  switch (job.errorCode) {
    case 'no_face': return t.aiNoFace;
    case 'minor': return t.aiAdultsOnly;
    default: return job.kind === 'photo' ? t.aiPhotoBlockedBody : t.aiBlockedBody;
  }
}

function Result({ job }: { job: Job }) {
  const t = useStrings();
  const language = useLanguage();
  const cell = Math.floor((useWindowDimensions().width - gutter * 2 - INSET * 2) / 3);
  const art = Math.min(122, cell - 2);
  const packs = usePacks((s) => s.packs).filter(isOwn);
  const { full: limited } = usePackLimits();
  const [left, setLeft] = useState<ReadonlySet<number>>(new Set());
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const chosen = job.stickers.filter((s) => !left.has(s.position));
  const open = packs.filter((p) => p.stickers.length + chosen.length <= MAX_STICKERS);
  const target = picked ?? (limited && open[0] ? open[0].id : NEW);

  const [asking, setAsking] = useState(false);
  const adding = asking || isDrawing(job);
  const count = useRef(job.stickers.length);
  const waiting = useRef(false);
  useEffect(() => {
    if (isDrawing(job)) {
      waiting.current = true;
    } else if (waiting.current) {
      waiting.current = false;
      if (job.stickers.length > count.current) haptic.success();
      else toast(t.aiFailed);
      count.current = job.stickers.length;
    }
  }, [job, t]);
  async function more() {
    if (adding) return;
    setAsking(true);
    try {
      await drawOneMore(job.id);
    } catch (error) {
      toast(problemText(error, t));
    } finally {
      setAsking(false);
    }
  }

  /** Aynı istek yeniden açılır; bu sonuç son çizimlerde durur. */
  const again = () => router.push(job.kind === 'photo' ? '/ai/photo' : { pathname: '/ai', params: { prompt: job.prompt ?? '' } });

  function toggle(position: number) {
    const next = new Set(left);
    if (!next.delete(position)) next.add(position);
    if (next.size < job.stickers.length) setLeft(next);
    else haptic.warning();
  }

  async function save() {
    if (busy !== null) return;
    if (target === NEW && limited) return router.push('/pack/limit');
    setBusy(0);
    try {
      const id = await saveJob(job, chosen, target === NEW ? null : target, job.title ?? t.packDefault, language, setBusy);
      const total = usePacks.getState().packs.find((p) => p.id === id)?.stickers.length ?? 0;
      router.dismissTo('/packs');
      // Poşet açılışının kendi titreşimi var.
      if (total >= MIN_STICKERS) return router.push({ pathname: '/pack/ready', params: { id } });
      haptic.success();
      router.push({ pathname: '/pack/[id]', params: { id } });
    } catch (error) {
      console.warn('AI sticker kaydedilemedi', error);
      toast(t.saveFailed);
      setBusy(null);
    }
  }

  return (
    <Screen>
      <TopBar
        left={<IconButton name="close" label={t.close} disabled={busy !== null} onPress={() => router.back()} />}
        right={(
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <IconButton name="flag" label={t.reportLabel} disabled={busy !== null} onPress={() => router.push({ pathname: '/report', params: { type: 'ai', id: job.id } })} />
            <IconButton name="undo" label={t.aiAgain} disabled={busy !== null} onPress={again} />
          </View>
        )}
      />
      <Animated.View entering={FadeIn.duration(220)} style={{ flex: 1 }}>
        <Title size={28}>{job.title ?? t.packReady}</Title>
        <Body style={{ marginTop: 5 }}>{t.dropUnwanted}</Body>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 16 }}>
          <View style={[styles.sheet, continuous]}>
            <View style={StyleSheet.absoluteFill}><Image source={FOILS[foilFor(styleColor(job.style))].whole} contentFit="fill" style={styles.foil} /></View>
            <View style={styles.shade} />
          {job.stickers.map((s, i) => {
            const out = left.has(s.position);
            return (
              <Touch
                key={s.position} feedback="select" disabled={busy !== null} accessibilityRole="checkbox" accessibilityState={{ checked: !out }} accessibilityLabel={s.caption || s.emoji}
                onPress={() => toggle(s.position)} style={[styles.sticker, { width: cell, opacity: out ? 0.25 : 1 }]}>
                <Image source={{ uri: s.url, cacheKey: `${job.id}-${s.position}` }} contentFit="contain" transition={160} style={{ width: art, height: art, transform: [{ rotate: `${TURNS[i % TURNS.length]}deg` }] }} />
                <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.caption}>{s.caption}</Text>
              </Touch>
            );
          })}
          {(adding || (job.moreLeft ?? 0) > 0) && (
            <Touch disabled={busy !== null || adding} accessibilityState={{ busy: adding }} onPress={more} style={[styles.more, continuous, { width: cell - 8 }]}>
              {adding ? <ActivityIndicator color={colors.text} /> : <Icon name="plus" size={28} />}
              <Text numberOfLines={2} maxFontSizeMultiplier={1.2} style={[styles.caption, { textAlign: 'center' }]}>{adding ? t.aiDrawing : t.aiOneMore}</Text>
            </Touch>
          )}
          </View>
        </ScrollView>
      </Animated.View>
      {open.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.targets} contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}>
          {[{ id: NEW, name: t.newPack }, ...open].map(({ id, name }) => {
            const on = id === target;
            return (
              <Touch
                key={id} feedback="select" disabled={busy !== null} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPicked(id)}
                style={[styles.target, on && { backgroundColor: colors.text }]}>
                <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.targetText, on && { color: colors.background }]}>{name}</Text>
              </Touch>
            );
          })}
        </ScrollView>
      )}
      <Button disabled={busy !== null} label={busy !== null ? t.making(busy, chosen.length) : t.aiKeep(chosen.length)} onPress={save} />
    </Screen>
  );
}

export function AiJobScreen() {
  const t = useStrings();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: job, error, refetch } = useJob(id);
  const done = job?.status === 'done';
  const drawing = job ? isDrawing(job) : false;
  // İlk çizim bir kez bittiyse sonraki çizim yalnız eklenen sticker'dır; eldekiler ekranda kalır.
  const [finished, setFinished] = useState(false);
  /** Ekran çizim sürerken açıldıysa sonuç, holo sticker uçtuktan sonra gelir. */
  const [covered, setCovered] = useState(false);
  if (done && !finished) setFinished(true);
  if (drawing && !finished && !covered) setCovered(true);
  const reveal = useCallback(() => {
    setCovered(false);
    haptic.success();
  }, []);

  if (job && covered && (drawing || (done && job.stickers.length > 0))) return <Waiting job={job} onEnd={reveal} />;
  if (job && (done || (drawing && finished)) && job.stickers.length > 0) return <Result job={job} />;
  const bar = <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />;
  if (!job) return <Screen>{bar}<View style={styles.center}><LoadState error={error} retry={refetch} /></View></Screen>;
  const refused = job.errorCode !== null && !BROKEN.has(job.errorCode);
  return (
    <Screen>
      {bar}
      <View style={styles.center}>
        {done
          ? <Empty character="hayalet" face="uykulu" title={t.aiGone} body={t.aiGoneBody} />
          : <Empty character="robot" face="hasta" title={refused ? t.aiBlocked : t.aiFailed} body={refused ? refusal(job, t) : t.aiFailedBody} />}
      </View>
      <Button label={t.aiAgain} onPress={() => router.replace(job.kind === 'photo' ? '/ai/photo' : '/ai')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  more: { height: 140, margin: 4, marginVertical: 8, borderRadius: 28, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6 },
  center: { flex: 1, justifyContent: 'center' },
  sheet: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 34, overflow: 'hidden', paddingHorizontal: INSET, paddingTop: 12, paddingBottom: 14 },
  foil: { position: 'absolute', left: '-6%', top: '-12%', width: '112%', height: '124%' },
  shade: { ...StyleSheet.absoluteFill, borderRadius: 34, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(0,0,0,0.5)' },
  sticker: { height: 156, alignItems: 'center', justifyContent: 'center', gap: 2 },
  caption: { color: colors.text, fontSize: 13, fontWeight: '700' },
  targets: { flexGrow: 0, marginHorizontal: -gutter, marginBottom: 12 },
  target: { minHeight: 44, maxWidth: 200, borderRadius: 22, paddingHorizontal: 17, justifyContent: 'center', backgroundColor: colors.surface2 },
  targetText: { color: colors.text, fontSize: 15, fontWeight: '600' },
});
