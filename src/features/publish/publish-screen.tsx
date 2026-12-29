import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { LoadState } from '@/features/discover/load-state';
import { useMe } from '@/features/people/api';
import { coverOf, usePacks } from '@/features/packs/store';
import { errorCode } from '@/shared/api/errors';
import { stickerUri } from '@/shared/files';
import { compact } from '@/shared/format';
import { problemText } from '@/shared/api/problem';
import { useLanguage, useStrings } from '@/shared/i18n';
import { rulesUrl } from '@/shared/links';
import { colors, continuous, gutter } from '@/shared/theme';
import { Empty } from '@/shared/ui/empty';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Glow } from '@/shared/ui/glow';
import { Button, IconButton, TopBar } from '@/shared/ui/primitives';
import { Row, Rows, SwitchRow } from '@/shared/ui/rows';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { StickerArt } from '@/shared/ui/sticker-art';
import { CATEGORIES, type Category, publish, unpublish, useOwnPack } from './publish';
import { RejectedView } from './rejected-view';

export function PublishScreen() {
  const t = useStrings();
  const language = useLanguage();
  const { id, sticker: stickerId } = useLocalSearchParams<{ id: string; sticker?: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === id));
  // Paketsiz paylaşımda yalnız bu sticker gider.
  const single = pack?.stickers.find((s) => s.id === stickerId);
  const published = stickerId ? single?.published : pack?.published;
  const updatePack = usePacks((s) => s.updatePack);
  const me = useMe();
  const remote = useOwnPack(published?.id);
  const [name, setName] = useState(pack?.name ?? '');
  const [category, setCategory] = useState<Category>((published?.category as Category) ?? 'komik');
  const [mine, setMine] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  const close = <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} title={t.postIt} />;
  const waiting = !me.data || (published && !remote.data && errorCode(remote.error) !== 'pack_not_found');
  if (!pack || (stickerId && !single)) return <Screen>{close}</Screen>;
  if (waiting) {
    return <Screen>{close}<View style={{ flex: 1, justifyContent: 'center' }}><LoadState error={me.error ?? remote.error} retry={() => { me.refetch(); remote.refetch(); }} /></View></Screen>;
  }
  if (!me.data.username) return <Redirect href={{ pathname: '/account', params: { packId: id, sticker: stickerId } }} />;

  async function run(work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    try {
      await work();
      setEditing(false);
    } catch (error) {
      console.warn('Yayınlama olmadı', error);
      toast(errorCode(error) === 'text_not_allowed' ? t.titleRude : problemText(error, t));
    } finally {
      setBusy(false);
    }
  }

  const status = remote.data?.status;
  if (remote.data && !editing) {
    if (status === 'in_review') {
      return (
        <Screen>{close}
          <Empty character="kopek" face="havali" size={230} titleSize={32} title={t.onItsWay} body={t.onItsWayBody} style={{ flex: 1 }} />
          <Button label={t.backToDiscover} onPress={() => router.dismissTo('/')} />
        </Screen>
      );
    }
    if (status === 'rejected' || status === 'hidden') return <RejectedView pack={remote.data} busy={busy} run={run} />;
    if (status === 'published') {
      return (
        <Screen>{close}
          <Empty
            character="kedi" face="havali" size={200} titleSize={30} title={t.isLive} style={{ flex: 1 }}
            body={t.liveStats(compact(remote.data.takeCount, language), compact(remote.data.likeCount, language))}
          />
          <View style={{ gap: 9 }}>
            <Button label={t.seeInDiscover} onPress={() => router.push(single
              ? { pathname: '/sticker', params: { sticker: remote.data.stickers[0].id, remote: remote.data.id, alone: '1' } }
              : { pathname: '/p/[id]', params: { id: remote.data.id } })} />
            {!single && <Button tone="secondary" label={t.updatePost} disabled={busy} onPress={() => setEditing(true)} />}
            <Button tone="plain" label={t.takeDown} disabled={busy} onPress={() => run(() => unpublish(remote.data.id))} />
          </View>
        </Screen>
      );
    }
  }

  const cover = pack.stickers[0];
  const sent = single ? [single] : pack.stickers;
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Screen>
        <Glow color={pack.color} opacity={0.33} y="24%" />
        {close}
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 14, paddingBottom: 20 }}>
          <View style={{ alignItems: 'center', transform: [{ rotate: '-4deg' }] }}>
            {single ? <View accessible accessibilityRole="image" accessibilityLabel={single.emojis.join(' ')}><StickerArt uri={stickerUri(single.file)} framed={single.animated} size={210} /></View> : <FoilBag width={150} color={pack.color} title={name || pack.name} subtitle={t.stickers(pack.stickers.length)} cover={coverOf(cover)} />}
          </View>
          {!single && <Text style={styles.heading}>{t.name}</Text>}
          {!single && <TextInput accessibilityLabel={t.packName} value={name} onChangeText={setName} maxLength={40} returnKeyType="done" style={[styles.input, continuous]} />}
          <Text style={styles.heading}>{t.whereToPost}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter, marginBottom: 18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: gutter }}>
            {CATEGORIES.map((item) => {
              const on = item === category;
              return (
                <Touch key={item} feedback="select" accessibilityState={{ selected: on }} onPress={() => setCategory(item)} style={[styles.chip, on && { backgroundColor: colors.text }]}>
                  <Text style={[styles.chipText, on && { color: colors.background }]}>{t.categories[item]}</Text>
                </Touch>
              );
            })}
          </ScrollView>
          <Rows>
            {sent.some((s) => s.ai) ? <Row title={t.aiLabel} right={<Text style={{ color: colors.textSecondary, fontSize: 15 }}>{t.always}</Text>} /> : null}
            <SwitchRow title={t.rights} detail={t.rightsBody} value={mine} onChange={setMine} />
            <SwitchRow title={t.rules} detail={t.rulesBody} value={agreed} onChange={setAgreed} />
            <Row title={t.readRules} onPress={() => Linking.openURL(rulesUrl(language))} />
          </Rows>
          <Text style={styles.note}>{t.checkedByAi}</Text>
        </ScrollView>
        <Button
          label={busy ? t.sending : t.share} disabled={!mine || !agreed || (!single && !name.trim()) || busy}
          onPress={() => run(async () => {
            if (single) return publish(pack.id, category, { stickerId: single.id, title: t.singleTitle });
            if (name.trim() !== pack.name) updatePack(pack.id, { name: name.trim() });
            await publish(pack.id, category);
          })}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.textSecondary, fontSize: 15, fontWeight: '600', marginTop: 20, marginBottom: 9 },
  input: { minHeight: 54, borderRadius: 18, backgroundColor: colors.surface, color: colors.text, fontSize: 17, fontWeight: '600', paddingHorizontal: 16 },
  note: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', marginTop: 12 },
  chip: { height: 44, paddingHorizontal: 17, borderRadius: 22, backgroundColor: colors.surface2, justifyContent: 'center' },
  chipText: { color: colors.text, fontSize: 15, fontWeight: '600' },
});
