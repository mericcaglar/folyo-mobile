import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedAd } from '@/features/ads/feed-ad';
import { AD_DEFAULTS, feedRows } from '@/features/ads/rules';
import { HAS_ADS } from '@/features/ads/start';
import { BellButton } from '@/features/people/bell-button';
import { useTrackingAsk } from '@/features/ads/tracking';
import { useSubscription } from '@/features/plus/subscription';
import { useIsPlus } from '@/features/plus/use-plus';
import { useConfig } from '@/shared/api/config';
import { queryClient } from '@/shared/api/query';
import type { CharacterId, FaceId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { colors, continuous, fonts, gutter, mix } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Empty } from '@/shared/ui/empty';
import { Floating } from '@/shared/ui/living';
import { Logo } from '@/shared/ui/logo';
import { Button, IconButton, Segments } from '@/shared/ui/primitives';
import { PullRefresh } from '@/shared/ui/pull-refresh';
import { Pinned, ScrollHeader, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { Touch } from '@/shared/ui/touch';
import { type Mood, type PackCard, type SingleSticker, useDailyPack, useFollowingFeed, usePackFeed, useStickerFeed } from './api';
import { LoadState } from './load-state';
import { FALLBACK_COLOR, PublicPackCard } from './pack-card';

const MOODS = [
  { id: 'fine', value: 'iyiyim', colors: ['#8590FF', '#414BAC'], character: 'kedi', face: 'gulen' },
  { id: 'laughing', value: 'koptum', colors: ['#D66B55', '#882B18'], character: 'cay', face: 'kahkaha' },
  { id: 'angry', value: 'sinirliyim', colors: ['#F5C944', '#A37C09'], character: 'civciv', face: 'kizgin' },
  { id: 'love', value: 'asik', colors: ['#C585F4', '#7941A2'], character: 'unicorn', face: 'asik' },
  { id: 'sleepy', value: 'uykum_var', colors: ['#86A8C8', '#42607C'], character: 'koala', face: 'uykulu' },
  { id: 'done', value: 'bittim', colors: ['#F480B4', '#A13C6B'], character: 'kurabiye', face: 'aglayan' },
  { id: 'cool', value: 'havali', colors: ['#E8B357', '#97691A'], character: 'aslan', face: 'havali' },
] as const satisfies readonly { id: string; value: Mood; colors: readonly [string, string]; character: CharacterId; face: FaceId }[];

const TABS_HEIGHT = 66;
const TABS = ['packs', 'singles', 'following'] as const;

export function DiscoverScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [mood, setMood] = useState<Mood | null>(null);
  const [tabIndex, setTab] = useState(0);
  const top = useHeaderHeight();
  const { scroll } = useScrollHeader();
  const [tabsAt, setTabsAt] = useState<number | null>(null);
  const logo = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(scroll.get(), [0, 60], [1, 0.8], 'clamp') }] }));
  const tab = TABS[tabIndex];
  const daily = useDailyPack();
  const packs = usePackFeed(mood, tab === 'packs');
  const singles = useStickerFeed(mood, tab === 'singles');
  const following = useFollowingFeed(tab === 'following');
  const list = { packs, singles, following }[tab];
  const items: (PackCard | SingleSticker)[] = list.data?.pages.flatMap((page): (PackCard | SingleSticker)[] => page.items) ?? [];
  // Üyelik belli olmadan reklam yeri açılmaz; üyede SDK hiç başlamaz.
  const { data: subscription } = useSubscription();
  const plus = useIsPlus();
  const { data: config } = useConfig();
  useTrackingAsk();
  const rows = feedRows(items, HAS_ADS && tab === 'packs' && subscription && !plus ? config?.ads ?? AD_DEFAULTS : null);
  const column = (width - gutter * 2 - 12) / 2;

  const header = (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.moods} contentContainerStyle={styles.moodsContent}>
        {MOODS.map((item) => {
          const on = mood === item.value;
          return (
            <Touch
              key={item.id} feedback="select" accessibilityLabel={t.moods[item.id]} accessibilityState={{ selected: on }}
              onPress={() => {
                setMood(on ? null : item.value);
                if (tab === 'following') setTab(0);
              }}
              style={[styles.mood, mood !== null && !on && { opacity: 0.45 }]}>
              <LinearGradient colors={item.colors} style={[styles.moodCircle, on && { borderColor: colors.text }]}>
                <Character id={item.character} face={item.face} size={62} />
              </LinearGradient>
              <Text numberOfLines={1} style={styles.moodText}>{t.moods[item.id]}</Text>
            </Touch>
          );
        })}
      </ScrollView>
      {!mood && daily.data?.pack && <DailyPack pack={daily.data.pack} />}
      {/* Sekmelerin yeri; kendisi üstte sabit durabilsin diye listenin dışında çizilir. */}
      <View onLayout={(event) => setTabsAt(event.nativeEvent.layout.y + top)} style={{ height: TABS_HEIGHT, marginTop: 8, marginBottom: 8 }} />
    </View>
  );

  const empty = list.data ? (
    tab === 'following'
      ? <Empty character="hayalet" face="aglayan" size={130} titleSize={22} title={t.followingEmpty} body={t.followingEmptyBody} style={{ paddingVertical: 24 }} />
      : (
        <Empty character="kedi" face="saskin" size={150} titleSize={22} title={t.feedEmpty} body={t.feedEmptyBody} style={{ paddingVertical: 24 }}>
          <Button icon="plus" label={t.makeSticker} onPress={() => router.navigate('/create')} />
        </Empty>
      )
  ) : <LoadState error={list.error} retry={() => list.refetch()} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
    <PullRefresh
      top={top} scroll={scroll}
      pinned={
        <Pinned scroll={scroll} at={tabsAt}>
          <View style={{ height: TABS_HEIGHT, paddingHorizontal: gutter, justifyContent: 'center' }}>
            <Segments options={[t.packs, t.singles, t.following]} value={tabIndex} onChange={setTab} />
          </View>
        </Pinned>
      }
      onRefresh={() => queryClient.invalidateQueries({ queryKey: ['feed'] })}>{(pull) => (
    <Animated.FlatList
      {...pull}
      data={rows}
      keyExtractor={(row) => row.key}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingTop: top, paddingHorizontal: gutter, paddingBottom: insets.bottom + 90 }}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={colors.textSecondary} /> : undefined}
      onEndReachedThreshold={0.6}
      onEndReached={() => {
        if (list.hasNextPage && !list.isFetchingNextPage) list.fetchNextPage();
      }}
      renderItem={({ item: row }) => row.kind === 'ad' ? <FeedAd slot={row.slot} /> : (
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
          {row.items.map((item) => 'covers' in item
            ? <PublicPackCard key={item.id} pack={item} width={column} />
            : <Single key={item.id} sticker={item} size={column} />)}
        </View>
      )}
    />
    )}</PullRefresh>
    <ScrollHeader
      scroll={scroll} title="" left={<Animated.View style={[{ transformOrigin: '0% 50%' }, logo]}><Logo size={30} /></Animated.View>}
      right={(
        <>
          <IconButton name="search" label={t.search} onPress={() => router.push('/search')} />
          <BellButton />
        </>
      )}
    />
    </View>
  );
}

function DailyPack({ pack }: { pack: PackCard }) {
  const t = useStrings();
  const color = pack.color ?? FALLBACK_COLOR;
  return (
    <Touch
      accessibilityLabel={`${t.packOfDay}: ${pack.title}`}
      onPress={() => router.push({ pathname: '/p/[id]', params: { id: pack.id } })}>
      <LinearGradient
        colors={[mix(color, '#000000', 0.72), mix(color, '#000000', 0.2), mix(color, '#FFFFFF', 0.35)]}
        start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={[styles.hero, continuous]}>
        <View style={styles.badge}><Text style={styles.badgeText}>{t.packOfDay}</Text></View>
        {pack.covers[0] && <Floating style={styles.heroImage}><Image source={{ uri: pack.covers[0].url }} contentFit="contain" transition={120} style={StyleSheet.absoluteFill} /></Floating>}
        <View style={{ width: '48%' }}>
          <Text numberOfLines={3} style={styles.heroTitle}>{pack.title}</Text>
          <Text numberOfLines={2} style={styles.heroMeta}>{pack.owner.username && `@${pack.owner.username}\n`}{t.stickers(pack.stickerCount)}</Text>
        </View>
      </LinearGradient>
    </Touch>
  );
}

function Single({ sticker, size }: { sticker: SingleSticker; size: number }) {
  return (
    <Touch accessibilityLabel={sticker.label ?? sticker.emojis.join(' ')}
      onPress={() => router.push({ pathname: '/p/[id]', params: { id: sticker.pack.id } })}
      style={[styles.single, continuous, { width: size, height: size }]}>
      <Image source={{ uri: sticker.thumbUrl }} contentFit="contain" transition={120} style={{ width: size * 0.8, height: size * 0.8 }} />
    </Touch>
  );
}

const styles = StyleSheet.create({
  moods: { marginHorizontal: -gutter, marginTop: 10, marginBottom: 16, flexGrow: 0 },
  moodsContent: { paddingHorizontal: gutter, gap: 12 },
  mood: { width: 72, alignItems: 'center', gap: 5 },
  moodCircle: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  moodText: { color: colors.textSoft, fontSize: 13, fontWeight: '600' },
  hero: { height: 214, borderRadius: 32, overflow: 'hidden', padding: 20, justifyContent: 'space-between' },
  heroImage: { position: 'absolute', right: 0, top: 10, width: 194, height: 194 },
  heroTitle: { fontFamily: fonts.display, color: '#FFFFFF', fontSize: 25, lineHeight: 28, letterSpacing: -1.4 },
  heroMeta: { color: '#FFFFFF', fontSize: 14, lineHeight: 19, fontWeight: '600', marginTop: 8 },
  badge: { alignSelf: 'flex-start', backgroundColor: colors.text, borderRadius: 9, paddingHorizontal: 11, paddingVertical: 5, transform: [{ rotate: '-3deg' }] },
  badgeText: { color: colors.background, fontSize: 13, fontWeight: '800' },
  single: { borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
