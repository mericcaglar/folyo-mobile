import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useIsPlus } from '@/features/plus/use-plus';
import { LoadState } from '@/features/discover/load-state';
import { FREE_PACKS, isOwn, MAX_STICKERS, MIN_STICKERS, usePacks } from '@/features/packs/store';
import { errorCode } from '@/shared/api/errors';
import { haptic } from '@/shared/haptics';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Empty } from '@/shared/ui/empty';
import { Icon } from '@/shared/ui/icon';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { drawOneMore, isDrawing, type Job, useJob } from './api';
import { saveJob } from './save';
import { Waiting } from './waiting';

const GAP = 9;
const NEW = 'new';
const REFUSED = new Set(['photo_not_allowed', 'not_allowed']);

function Result({ job }: { job: Job }) {
  const t = useStrings();
  const language = useLanguage();
  const cell = (useWindowDimensions().width - gutter * 2 - GAP * 2) / 3;
  const packs = usePacks((s) => s.packs).filter(isOwn);
  const limited = !useIsPlus() && packs.length >= FREE_PACKS;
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
      toast(errorCode(error)?.startsWith('ai_') ? t.aiClosed : t.actionFailed);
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
      haptic.success();
      const total = usePacks.getState().packs.find((p) => p.id === id)?.stickers.length ?? 0;
      router.dismissTo('/packs');
      if (total >= MIN_STICKERS) router.push({ pathname: '/send', params: { id } });
      else router.push({ pathname: '/pack/[id]', params: { id } });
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
        right={<IconButton name="undo" label={t.aiAgain} disabled={busy !== null} onPress={again} />}
      />
      <Animated.View entering={FadeIn.duration(220)} style={{ flex: 1 }}>
        <Title size={28}>{job.title ?? t.packReady}</Title>
        <Body style={{ marginTop: 5 }}>{t.dropUnwanted}</Body>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.grid}>
          {job.stickers.map((s) => {
            const out = left.has(s.position);
            return (
              <Touch
                key={s.position} feedback="select" disabled={busy !== null} accessibilityRole="checkbox" accessibilityState={{ checked: !out }} accessibilityLabel={s.caption || s.emoji}
                onPress={() => toggle(s.position)} style={[styles.sticker, continuous, { width: cell, opacity: out ? 0.25 : 1 }]}>
                <Image source={{ uri: s.url, cacheKey: `${job.id}-${s.position}` }} contentFit="contain" transition={160} style={{ width: cell - 24, height: 92 }} />
                <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.caption}>{s.caption}</Text>
              </Touch>
            );
          })}
          {(adding || (job.moreLeft ?? 0) > 0) && (
            <Touch disabled={busy !== null || adding} accessibilityState={{ busy: adding }} onPress={more} style={[styles.more, continuous, { width: cell }]}>
              {adding ? <ActivityIndicator color={colors.text} /> : <Icon name="plus" size={28} />}
              <Text numberOfLines={2} maxFontSizeMultiplier={1.2} style={[styles.caption, { textAlign: 'center' }]}>{adding ? t.aiDrawing : t.aiOneMore}</Text>
            </Touch>
          )}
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
  const waited = useRef(false);
  const done = job?.status === 'done';
  const drawing = job ? isDrawing(job) : false;
  // İlk çizim bir kez bittiyse sonraki çizim yalnız eklenen sticker'dır; eldekiler ekranda kalır.
  const [finished, setFinished] = useState(false);
  if (done && !finished) setFinished(true);
  useEffect(() => {
    if (finished) return;
    if (drawing) waited.current = true;
  }, [drawing, finished]);
  useEffect(() => {
    if (finished && waited.current) haptic.success();
  }, [finished]);

  if (job && (done || (drawing && finished)) && job.stickers.length > 0) return <Result job={job} />;
  if (job && drawing) return <Waiting job={job} />;
  const bar = <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />;
  if (!job) return <Screen>{bar}<View style={styles.center}><LoadState error={error} retry={refetch} /></View></Screen>;
  const refused = REFUSED.has(job.errorCode ?? '');
  return (
    <Screen>
      {bar}
      <View style={styles.center}>
        {done
          ? <Empty character="hayalet" face="uykulu" title={t.aiGone} body={t.aiGoneBody} />
          : <Empty character="robot" face="hasta" title={t.aiFailed} body={refused ? t.aiNotAllowed : t.aiFailedBody} />}
      </View>
      <Button label={t.aiAgain} onPress={() => router.replace(job.kind === 'photo' ? '/ai/photo' : '/ai')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  more: { height: 136, borderRadius: 28, borderWidth: 2, borderColor: colors.surface3, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6 },
  center: { flex: 1, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingVertical: 18 },
  sticker: { height: 136, borderRadius: 28, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 6 },
  caption: { color: colors.text, fontSize: 13, fontWeight: '700' },
  targets: { flexGrow: 0, marginHorizontal: -gutter, marginBottom: 12 },
  target: { minHeight: 44, maxWidth: 200, borderRadius: 22, paddingHorizontal: 17, justifyContent: 'center', backgroundColor: colors.surface2 },
  targetText: { color: colors.text, fontSize: 15, fontWeight: '600' },
});
