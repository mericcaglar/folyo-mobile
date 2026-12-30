import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { CharacterId } from '@/shared/characters';
import { useConfig } from '@/shared/api/config';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Icon } from '@/shared/ui/icon';
import { FoilFill, Floating } from '@/shared/ui/living';
import { Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { Touch } from '@/shared/ui/touch';
import { isDrawing, STYLES, type Style, useJobs, useQuota } from './api';
import { styleColor } from './save';
import { useDraw } from './use-draw';

const SAMPLES: Record<Style, CharacterId> = { pelus: 'kedi', oyuncak: 'robot', parlak: 'kalp', yumusak: 'hayalet' };
const MIN_PROMPT = 2;

export function QuotaBadge() {
  const t = useStrings();
  const quota = useQuota().data;
  if (!quota) return null;
  const { next, subscription } = quota;
  const label = !next ? t.aiNoneLeft
    : next.source === 'subscription' ? t.aiPacksLeft(subscription?.remaining ?? 0)
    : next.source === 'credit' ? t.aiPacksLeft(quota.credits)
    : t.aiStickersFree(next.stickers);
  return (
    <View style={styles.badge}>
      <FoilFill />
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.badgeText}>{label}</Text>
    </View>
  );
}

export function AiTextScreen() {
  const t = useStrings();
  const language = useLanguage();
  const [prompt, setPrompt] = useState(useLocalSearchParams<{ prompt?: string }>().prompt ?? '');
  const [style, setStyle] = useState<Style>('pelus');
  const { busy, draw, blocked, unblock } = useDraw();

  function write(next: string) {
    setPrompt(next);
    unblock();
  }
  const ideas = useConfig().data?.aiIdeas[language] ?? [];
  const jobs = (useJobs().data ?? []).filter((job) => isDrawing(job) || job.stickers.length > 0);

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen>
        <Glow color={styleColor(style)} opacity={0.33} y="18%" />
        <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} right={<QuotaBadge />} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={styles.page}>
          <View style={styles.head}>
            <Title size={34} style={{ flex: 1, marginBottom: 12 }}>{t.aiTitle}</Title>
            <Floating style={{ marginBottom: -14 }}><Character id="avokado" face="kizgin" size={118} style={{ transform: [{ rotate: '8deg' }] }} /></Floating>
          </View>
          <View style={[styles.box, continuous]}>
            <TextInput
              accessibilityLabel={t.aiPrompt} placeholder={t.aiPromptHint} placeholderTextColor={colors.placeholder} value={prompt} onChangeText={write}
              multiline maxLength={200} submitBehavior="blurAndSubmit" returnKeyType="done" style={styles.input}
            />
            <IconButton name="photo" label={t.aiFromPhoto} background={colors.surface3} onPress={() => router.replace('/ai/photo')} />
          </View>
          {blocked && (
            <View accessibilityLiveRegion="assertive" style={[styles.blocked, continuous]}>
              <Icon name="flag" size={20} color={colors.dangerText} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.blockedTitle}>{t.aiBlocked}</Text>
                <Text style={styles.blockedText}>{t.aiBlockedBody}</Text>
              </View>
            </View>
          )}
          {ideas.length > 0 && <Text accessibilityRole="header" style={styles.heading}>{t.aiIdeasTitle}</Text>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.wide} contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}>
            {ideas.map((idea) => (
              <Touch key={idea} feedback="select" onPress={() => write(idea)} style={styles.idea}>
                <Text maxFontSizeMultiplier={1.3} style={styles.ideaText}>{idea}</Text>
              </Touch>
            ))}
          </ScrollView>
          <Text accessibilityRole="header" style={styles.heading}>{t.aiStyle}</Text>
          <View style={{ flexDirection: 'row', gap: 9 }}>
            {STYLES.map((id) => (
              <Touch
                key={id} feedback="select" accessibilityRole="radio" accessibilityState={{ checked: id === style }} onPress={() => setStyle(id)}
                style={[styles.style, continuous, id === style && { borderColor: colors.text }]}>
                <Character id={SAMPLES[id]} face="gulen" size={58} />
                <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={styles.styleText}>{t.aiStyles[id]}</Text>
              </Touch>
            ))}
          </View>
          {jobs.length > 0 && <Text accessibilityRole="header" style={styles.heading}>{t.aiRecent}</Text>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.wide} contentContainerStyle={{ paddingHorizontal: gutter, gap: 9 }}>
            {jobs.map((job) => (
              <Touch
                key={job.id} accessibilityLabel={`${job.title ?? job.prompt ?? t.ai3d}${isDrawing(job) ? `, ${t.aiDrawing}` : ''}`}
                onPress={() => router.push({ pathname: '/ai/[id]', params: { id: job.id } })} style={[styles.job, continuous]}>
                {job.stickers[0] ? <Image source={{ uri: job.stickers[0].url, cacheKey: `${job.id}-0` }} contentFit="contain" style={{ width: 66, height: 66 }} /> : <ActivityIndicator color={colors.text} style={{ height: 66 }} />}
                <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.styleText}>{job.title ?? job.prompt ?? t.ai3d}</Text>
              </Touch>
            ))}
          </ScrollView>
        </ScrollView>
        <Text maxFontSizeMultiplier={1.3} style={styles.note}>{t.aiTextNote}</Text>
        <Button icon="auto" label={busy ? t.aiStarting : t.aiMake} disabled={busy || prompt.trim().length < MIN_PROMPT} onPress={() => draw({ kind: 'text', prompt: prompt.trim(), style })} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 9, overflow: 'hidden', paddingHorizontal: 11, paddingVertical: 5 },
  badgeText: { color: colors.background, fontSize: 13, fontWeight: '800' },
  note: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', marginVertical: 8 },
  page: { paddingHorizontal: gutter, paddingBottom: 20 },
  head: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 4 },
  box: { borderRadius: 28, backgroundColor: colors.surface2, padding: 16, gap: 8 },
  blocked: { flexDirection: 'row', gap: 12, borderRadius: 24, backgroundColor: colors.surface, padding: 16, marginTop: 12 },
  blockedTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  blockedText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  input: { minHeight: 82, color: colors.text, fontSize: 20, lineHeight: 27, fontWeight: '600', textAlignVertical: 'top', padding: 0 },
  heading: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 22, marginBottom: 10 },
  wide: { marginHorizontal: -gutter, flexGrow: 0 },
  idea: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: colors.surface },
  ideaText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  style: { flex: 1, height: 100, borderRadius: 24, borderWidth: 2.5, borderColor: 'transparent', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 3 },
  styleText: { color: colors.text, fontSize: 13, fontWeight: '600', maxWidth: '100%' },
  job: { width: 108, height: 112, borderRadius: 24, padding: 8, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
