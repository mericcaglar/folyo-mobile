import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedAd } from '@/features/ads/feed-ad';
import { AD_DEFAULTS, feedRows } from '@/features/ads/rules';
import { HAS_ADS } from '@/features/ads/start';
import { useSubscription } from '@/features/plus/subscription';
import { useIsPlus } from '@/features/plus/use-plus';
import { useConfig } from '@/shared/api/config';
import { queryClient } from '@/shared/api/query';
import { useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Empty } from '@/shared/ui/empty';
import { Button, IconButton, Segments } from '@/shared/ui/primitives';
import { PullRefresh } from '@/shared/ui/pull-refresh';
import { Pinned, ScrollHeader, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { Touch } from '@/shared/ui/touch';
import { type Mood, type PackCard, type SingleSticker, useFollowingFeed, usePackFeed, useStickerFeed } from './api';
import { BlankGrid } from './blank-bag';
import { LoadState } from './load-state';
import { MOODS } from './moods';
import { PublicPackCard } from './pack-card';
import { SingleCard } from './single-card';

const TABS_HEIGHT = 66;
const TABS = ['packs', 'singles', 'following'] as const;

/** Bütün paketler ve tekliler; duyguya göre süzülür. */
export function BrowseScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ mood?: Mood; tab?: (typeof TABS)[number] }>();
  const [mood, setMood] = useState<Mood | null>(params.mood ?? null);
  const [tabIndex, setTab] = useState(params.tab ? TABS.indexOf(params.tab) : 0);
  const top = useHeaderHeight();
  const { scroll } = useScrollHeader();
  const [tabsAt, setTabsAt] = useState<number | null>(null);
  const tab = TABS[tabIndex];
  const packs = usePackFeed(mood, tab === 'packs');
  const singles = useStickerFeed(mood, tab === 'singles');
  const following = useFollowingFeed(tab === 'following');
  const list = { packs, singles, following }[tab];
  const items: (PackCard | SingleSticker)[] = list.data?.pages.flatMap((page): (PackCard | SingleSticker)[] => page.items) ?? [];
  // Üyelik belli olmadan reklam yeri açılmaz; üyede SDK hiç başlamaz.
  const { data: subscription } = useSubscription();
  const plus = useIsPlus();
  const { data: config } = useConfig();
  const rows = feedRows(items, HAS_ADS && tab !== 'following' && subscription && !plus ? config?.ads ?? AD_DEFAULTS : null, tabIndex * 100);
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
              <View style={[styles.moodCircle, { backgroundColor: item.color }, on && { borderColor: colors.text }]}><Character id="kedi" face={item.face} size={60} /></View>
              <Text numberOfLines={1} style={styles.moodText}>{t.moods[item.id]}</Text>
            </Touch>
          );
        })}
      </ScrollView>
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
  ) : <LoadState error={list.error} retry={() => list.refetch()} waiting={<BlankGrid width={column} singles={tab === 'singles'} />} />;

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
      onRefresh={() => queryClient.invalidateQueries({ queryKey: ['feed', { packs: 'packs', singles: 'stickers', following: 'following' }[tab]] }, { throwOnError: true })}>{(pull) => (
    <Animated.FlatList
      {...pull}
      data={rows}
      keyExtractor={(row) => row.key}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingTop: top, paddingHorizontal: gutter, paddingBottom: insets.bottom + 24 }}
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
            : <SingleCard key={item.id} sticker={item} size={column} />)}
        </View>
      )}
    />
    )}</PullRefresh>
    <ScrollHeader
      always scroll={scroll} title={mood ? t.moods[MOODS.find((item) => item.value === mood)!.id] : t.discover}
      left={<IconButton name="back" label={t.back} onPress={() => router.back()} />}
      right={<IconButton name="search" label={t.search} onPress={() => router.push('/search')} />}
    />
    </View>
  );
}

const styles = StyleSheet.create({
  moods: { marginHorizontal: -gutter, marginTop: 10, marginBottom: 16, flexGrow: 0 },
  moodsContent: { paddingHorizontal: gutter, gap: 12 },
  mood: { width: 72, alignItems: 'center', gap: 5 },
  moodCircle: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  moodText: { color: colors.textSoft, fontSize: 13, fontWeight: '600' },
});
