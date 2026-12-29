import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSignInPrompt } from '@/features/account/sign-in-prompt';
import { FollowButton } from '@/features/people/follow-button';
import { errorCode } from '@/shared/api/errors';
import { FOILS, foilFor } from '@/shared/foils';
import { compact } from '@/shared/format';
import { useLanguage, useStrings } from '@/shared/i18n';
import { MOVE } from '@/shared/motion';
import { colors, continuous, fonts, gutter } from '@/shared/theme';
import { fitTitle } from '@/shared/title-lines';
import { Empty } from '@/shared/ui/empty';
import { BAG_RATIO, FoilBag } from '@/shared/ui/foil-bag';
import { Glow } from '@/shared/ui/glow';
import { Icon } from '@/shared/ui/icon';
import { Button, IconButton } from '@/shared/ui/primitives';
import { FadingHead, ScrollHeader, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { StickerArt } from '@/shared/ui/sticker-art';
import { Raised, Shine, Tilting, useTilt } from '@/shared/ui/tilt';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { likePack, type PackDetail, type RemoteSticker, usePublicPack } from './api';
import { BlankBag } from './blank-bag';
import { LoadState } from './load-state';
import { FALLBACK_COLOR, PublicPackCard, remoteCover } from './pack-card';
import { SectionHeading } from './section-heading';
import { useAddToChat } from './use-add-to-chat';

const BAG = 178;
const HEAD = 270;
const SECOND = 65;
/** Hücrelerin hafif eğrilikleri; sırayla döner. */
const TURNS = [-6, 3, -3, 5, -4, 4] as const;

/** Elde tutulan poşet. */
function HeldBag({ pack }: { pack: PackDetail }) {
  const { x, y, pan, sensor } = useTilt(BAG * 1.5, BAG * BAG_RATIO);
  const cover = remoteCover(pack);
  return (
    <GestureDetector gesture={pan}>
      <View style={{ width: BAG * 1.5, alignItems: 'center' }}>
        {sensor}
        <Tilting x={x} y={y}>
          <FoilBag width={BAG} color={pack.color ?? FALLBACK_COLOR} />
          <Shine x={x} style={{ top: '2%', left: '2%', right: '2%', bottom: '2%' }} />
          <Raised x={x} y={y}>
            {cover && <View style={{ position: 'absolute', left: '2%', top: '19%' }}><StickerArt uri={cover.uri} framed={cover.moves} size={BAG * 0.96} /></View>}
          </Raised>
        </Tilting>
      </View>
    </GestureDetector>
  );
}

function PackTitle({ children }: { children: string }) {
  const { width } = useWindowDimensions();
  const { lines, size } = fitTitle(children, { width: width - 44, size: 52, spacing: -0.07 });
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={children} style={{ alignItems: 'center', marginBottom: 14 }}>
      {lines.map((line, i) => <Text key={i} numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: fonts.display, color: colors.text, fontSize: size, lineHeight: size * 1.02, letterSpacing: size * -0.07 }}>{line}</Text>)}
    </View>
  );
}

function Cell({ sticker, order, size, onPress }: { sticker: RemoteSticker; order: number; size: number; onPress: () => void }) {
  return (
    <Touch accessibilityLabel={sticker.label ?? sticker.emojis.join(' ')} onPress={onPress} style={[styles.cell, { width: size }]}>
      <View style={{ transform: [{ rotate: `${TURNS[order % TURNS.length]}deg` }] }}>
        <StickerArt uri={sticker.url} framed={sticker.animated} size={size * 0.94} />
        {sticker.audioUrl && <View style={styles.sound}><Icon name="sound" size={14} /></View>}
      </View>
      {sticker.label && <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.label}>{sticker.label}</Text>}
    </Touch>
  );
}

/** Aşağı kaydırırken ikinci düğme çekilir, yukarı kaydırınca geri gelir. */
function useTucked(scroll: SharedValue<number>) {
  const tucked = useSharedValue(0);
  const goal = useSharedValue(0);
  useAnimatedReaction(() => scroll.get(), (now, before) => {
    if (before === null || Math.abs(now - before) < 4) return;
    const next = now > before && now > 70 ? 1 : 0;
    if (next === goal.get()) return;
    goal.set(next);
    tucked.set(withTiming(next, MOVE));
  });
  return tucked;
}

export function PublicPackScreen() {
  const t = useStrings();
  const language = useLanguage();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const top = useHeaderHeight();
  const { scroll, onScroll } = useScrollHeader();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: pack, error, refetch } = usePublicPack(id);
  const { busy, taken, add } = useAddToChat();
  // Sohbete ekleme bitip buraya dönünce sorulur.
  useSignInPrompt(taken);
  const tucked = useTucked(scroll);
  const actions = useAnimatedStyle(() => ({ transform: [{ translateY: tucked.get() * SECOND }] }));
  const second = useAnimatedStyle(() => ({ opacity: 1 - tucked.get() }));
  const cell = (width - gutter * 2 - 20) / 3;

  // Paylaşılan bağlantı ya da bildirim paketsiz bir sticker'a götürebilir.
  if (pack?.single) return <Redirect href={{ pathname: '/sticker', params: { sticker: pack.stickers[0].id, remote: id, alone: '1' } }} />;
  const color = pack?.color ?? FALLBACK_COLOR;
  const foil = FOILS[foilFor(color)];
  // Hareketli sticker yalnız videodan çıkar. Karakter mi fotoğraf mı olduğunu sunucu söylemez.
  const video = pack?.stickers.length ? pack.stickers.every((s) => s.animated) : false;
  const sound = !pack?.hasAudio ? null : pack.stickers.every((s) => s.audioUrl) ? t.allWithSound : t.withSound;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {!pack ? (
        <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: gutter }}>
          {errorCode(error) === 'pack_not_found'
            ? <Empty character="hayalet" face="saskin" title={t.packGone} body={t.packGoneBody} />
            : <LoadState error={error} retry={refetch} waiting={<BlankBag width={220} style={{ alignSelf: 'center' }} />} />}
        </View>
      ) : (
        <>
          <Animated.ScrollView
            onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: top, paddingBottom: 170 + insets.bottom }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height }}><Glow color={foil.color} opacity={0.5} y="16%" /></View>
            <FadingHead scroll={scroll} travel={HEAD}>
              <View style={{ alignItems: 'center' }}>
                <PackTitle>{pack.title}</PackTitle>
                <HeldBag pack={pack} />
              </View>
            </FadingHead>
            <View style={styles.owner}>
              <View style={{ flex: 1 }}>
                {pack.owner.username && (
                  <Text
                    accessibilityRole="link" numberOfLines={1} style={styles.ownerName}
                    onPress={() => router.push({ pathname: '/u/[username]', params: { username: pack.owner.username! } })}>
                    @{pack.owner.username}
                  </Text>
                )}
                <Text style={styles.meta}>
                  {pack.takeCount ? t.peopleGotIt(compact(pack.takeCount, language)) : t.stickers(pack.stickerCount)}
                  {sound && `, ${sound}`}
                  {pack.aiGenerated && ` · ${t.madeWithAi}`}
                </Text>
              </View>
              {pack.owner.username && <FollowButton username={pack.owner.username} following={pack.following} style={{ minHeight: 46, paddingHorizontal: 22 }} />}
            </View>
            <View style={[styles.sheet, continuous]}>
              <Image source={foil.whole} contentFit="fill" style={styles.texture} />
              <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,10,14,0.46)' }]} />
              <View style={[StyleSheet.absoluteFill, styles.sheetEdge, continuous]} />
              <View style={styles.grid}>
                {pack.stickers.map((s, i) => <Cell key={s.id} sticker={s} order={i} size={cell} onPress={() => router.push({ pathname: '/sticker', params: { sticker: s.id, remote: id } })} />)}
              </View>
            </View>
            {pack.similar.length > 0 && (
              <>
                <SectionHeading>{t.similar}</SectionHeading>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 18 }}>
                  {pack.similar.map((item) => <PublicPackCard key={item.id} pack={item} width={(width - gutter * 2 - 12) / 2} />)}
                </View>
              </>
            )}
          </Animated.ScrollView>
          <Animated.View pointerEvents="box-none" style={[styles.actions, actions]}>
            <LinearGradient
              colors={['rgba(15,15,17,0)', 'rgba(15,15,17,0.92)', colors.background]} locations={[0, 0.32, 1]} pointerEvents="box-none"
              style={[styles.fade, { paddingBottom: Math.max(insets.bottom, 16) + 4 }]}>
              <Button label={busy ? t.downloading : t.addToChat} disabled={busy} onPress={() => add(pack)} />
              <Animated.View style={second}><Button tone="secondary" label={video ? t.makeMine : t.makeSame} onPress={() => router.navigate('/create')} /></Animated.View>
            </LinearGradient>
          </Animated.View>
        </>
      )}
      <ScrollHeader
        travel={HEAD} scroll={scroll} title={pack?.title ?? ''} icon={pack && <FoilBag width={28} color={color} cover={remoteCover(pack)} />}
        left={<IconButton name="back" label={t.back} background="rgba(20,20,22,0.55)" onPress={() => router.back()} />}
        right={pack && (
          <>
            <IconButton
              name="heart" label={pack.liked ? t.unlike : t.like} color={pack.liked ? '#FF3B5C' : colors.text} filled={pack.liked} background="rgba(20,20,22,0.55)"
              onPress={() => likePack(id, !pack.liked).catch(() => toast(t.actionFailed))}
            />
            <IconButton name="share" label={t.share} background="rgba(20,20,22,0.55)" onPress={() => router.push({ pathname: '/share', params: { id, remote: id } })} />
            <IconButton name="flag" label={t.reportLabel} background="rgba(20,20,22,0.55)" onPress={() => router.push({ pathname: '/report', params: { type: 'pack', id, ownerId: pack.owner.id, username: pack.owner.username ?? '' } })} />
          </>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  fade: { paddingHorizontal: gutter, paddingTop: 34, gap: 9 },
  owner: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 26 },
  ownerName: { color: colors.text, fontSize: 17, fontWeight: '700', paddingVertical: 2 },
  meta: { color: '#CFCFD8', fontSize: 14, lineHeight: 19 },
  sheet: { borderRadius: 34, overflow: 'hidden', marginTop: 18, backgroundColor: colors.surface },
  sheetEdge: { borderRadius: 34, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  texture: { position: 'absolute', left: '-6%', top: '-12%', width: '112%', height: '124%' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, paddingTop: 16, paddingBottom: 18, rowGap: 8 },
  cell: { minHeight: 128, alignItems: 'center', justifyContent: 'center' },
  sound: { position: 'absolute', right: 4, top: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(15,15,17,0.72)', alignItems: 'center', justifyContent: 'center' },
  label: { color: colors.text, fontSize: 13, fontWeight: '700', paddingHorizontal: 4, marginTop: 2 },
});
