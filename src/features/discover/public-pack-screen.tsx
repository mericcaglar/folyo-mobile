import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSignInPrompt } from '@/features/account/sign-in-prompt';
import { FollowButton } from '@/features/people/follow-button';
import { errorCode } from '@/shared/api/errors';
import { compact } from '@/shared/format';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Empty } from '@/shared/ui/empty';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Glow } from '@/shared/ui/glow';
import { Button, IconButton, Title } from '@/shared/ui/primitives';
import { ScrollHeader, Shrinking, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { Icon } from '@/shared/ui/icon';
import { Touch } from '@/shared/ui/touch';
import { toast } from '@/shared/ui/toast';
import { isSingle, likePack, usePublicPack } from './api';
import { LoadState } from './load-state';
import { FALLBACK_COLOR, PublicPackCard } from './pack-card';
import { takePack } from './take-pack';

export function PublicPackScreen() {
  const t = useStrings();
  const language = useLanguage();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const top = useHeaderHeight();
  const { scroll, onScroll } = useScrollHeader();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: pack, error, refetch } = usePublicPack(id);
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState(false);
  // Sohbete ekleme bitip buraya dönünce sorulur.
  useSignInPrompt(taken);
  const cell = (width - gutter * 2 - 18) / 3;

  async function add() {
    if (!pack || busy) return;
    setBusy(true);
    try {
      const local = await takePack(pack);
      setTaken(true);
      router.push({ pathname: '/send', params: { id: local } });
    } catch (problem) {
      console.warn('Paket indirilemedi', problem);
      toast(t.downloadFailed);
    } finally {
      setBusy(false);
    }
  }

  // Paylaşılan bağlantı ya da bildirim paketsiz bir sticker'a götürebilir.
  if (pack && isSingle(pack)) return <Redirect href={{ pathname: '/sticker', params: { sticker: pack.stickers[0].id, remote: id, alone: '1' } }} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {!pack ? (
        <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: gutter }}>
          {errorCode(error) === 'pack_not_found'
            ? <Empty character="hayalet" face="saskin" title={t.packGone} body={t.packGoneBody} />
            : <LoadState error={error} retry={refetch} />}
        </View>
      ) : (
        <>
          <Animated.ScrollView
            onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: top + 8, paddingBottom: 170 + insets.bottom }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height }}><Glow color={pack.color ?? FALLBACK_COLOR} opacity={0.45} y="12%" /></View>
            <Shrinking scroll={scroll}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <View style={{ transform: [{ rotate: '-6deg' }] }}>
                <FoilBag width={128} color={pack.color ?? FALLBACK_COLOR} title={pack.title} image={pack.covers[0] && { uri: pack.covers[0].url }} />
              </View>
              <View style={{ flex: 1, alignItems: 'flex-start' }}>
                <Title size={23}>{pack.title}</Title>
                {pack.owner.username && (
                  <Text
                    accessibilityRole="link" style={styles.owner}
                    onPress={() => router.push({ pathname: '/u/[username]', params: { username: pack.owner.username! } })}>
                    @{pack.owner.username}
                  </Text>
                )}
                <Text style={styles.meta}>
                  {pack.takeCount ? t.peopleGotIt(compact(pack.takeCount, language)) : t.stickers(pack.stickerCount)}
                  {pack.aiGenerated && `\n${t.madeWithAi}`}
                </Text>
                {pack.owner.username && <FollowButton username={pack.owner.username} following={pack.following} style={{ marginTop: 10 }} />}
              </View>
            </View>
            </Shrinking>
            <View style={styles.grid}>
              {pack.stickers.map((s) => (
                <Touch
                  key={s.id} accessibilityLabel={s.label ?? s.emojis.join(' ')} onPress={() => router.push({ pathname: '/sticker', params: { sticker: s.id, remote: id } })}
                  style={[styles.cell, continuous, { width: cell, minHeight: cell }]}>
                  <Image source={{ uri: s.url }} contentFit="contain" transition={120} style={{ width: cell * 0.84, height: cell * 0.84 }} />
                  {s.label && <Text numberOfLines={1} style={styles.label}>{s.label}</Text>}
                  {s.audioUrl && <View style={styles.sound}><Icon name="sound" size={14} /></View>}
                </Touch>
              ))}
            </View>
            {pack.similar.length > 0 && (
              <>
                <Text style={styles.heading}>{t.similar}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 16 }}>
                  {pack.similar.map((item) => <PublicPackCard key={item.id} pack={item} width={(width - gutter * 2 - 12) / 2} />)}
                </View>
              </>
            )}
          </Animated.ScrollView>
          <LinearGradient
            colors={['rgba(15,15,17,0)', 'rgba(15,15,17,0.92)', colors.background]} locations={[0, 0.32, 1]} pointerEvents="box-none"
            style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) + 4 }]}>
            <Button icon="chat" label={busy ? t.downloading : t.addToChat} disabled={busy} onPress={add} />
            <Button tone="secondary" label={t.makeMine} onPress={() => router.navigate('/create')} />
          </LinearGradient>
        </>
      )}
      <ScrollHeader
        scroll={scroll} title={pack?.title ?? ''} icon={pack && <FoilBag width={27} color={pack.color ?? FALLBACK_COLOR} title="" image={pack.covers[0] && { uri: pack.covers[0].url }} />}
        left={<IconButton name="back" label={t.back} onPress={() => router.back()} />}
        right={pack && (
          <>
            <IconButton
              name="heart" label={pack.liked ? t.unlike : t.like} color={pack.liked ? '#FF3B5C' : colors.text} filled={pack.liked}
              onPress={() => likePack(id, !pack.liked).catch(() => toast(t.actionFailed))}
            />
            <IconButton name="share" label={t.share} onPress={() => router.push({ pathname: '/share', params: { id, remote: id } })} />
            <IconButton name="flag" label={t.reportLabel} onPress={() => router.push({ pathname: '/report', params: { type: 'pack', id, ownerId: pack.owner.id, username: pack.owner.username ?? '' } })} />
          </>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: gutter, paddingTop: 34, gap: 9 },
  owner: { color: colors.text, fontSize: 15, fontWeight: '600', marginTop: 8, paddingVertical: 4 },
  meta: { color: colors.textSoft, fontSize: 14, lineHeight: 19 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 22 },
  cell: { borderRadius: 26, backgroundColor: 'rgba(38,38,42,0.86)', alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  sound: { position: 'absolute', right: 8, top: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(15,15,17,0.72)', alignItems: 'center', justifyContent: 'center' },
  label: { color: colors.text, fontSize: 13, fontWeight: '700', paddingHorizontal: 8 },
  heading: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 28, marginBottom: 12 },
});
