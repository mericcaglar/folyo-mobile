import { router } from 'expo-router';
import { useRef } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedAd } from '@/features/ads/feed-ad';
import { HAS_ADS } from '@/features/ads/start';
import { useTrackingAsk } from '@/features/ads/tracking';
import { BellButton } from '@/features/people/bell-button';
import { useSubscription } from '@/features/plus/subscription';
import { useIsPlus } from '@/features/plus/use-plus';
import { queryClient } from '@/shared/api/query';
import { compact } from '@/shared/format';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { Empty } from '@/shared/ui/empty';
import { Logo } from '@/shared/ui/logo';
import { Button, IconButton } from '@/shared/ui/primitives';
import { PullRefresh } from '@/shared/ui/pull-refresh';
import { Shelf } from '@/shared/ui/rail';
import { ScrollHeader, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { toastDone } from '@/shared/ui/toast';
import { feedPacks, type PackCard, useDailyPack, useFollowingFeed, usePackFeed, useStickerFeed } from './api';
import { BlankBag } from './blank-bag';
import { MoodCard } from './home/mood-card';
import { PackStage, type StageHandle } from './home/pack-stage';
import { StageLoading } from './home/stage-loading';
import { Scattered } from './home/scattered';
import { LoadState } from './load-state';
import { countNew } from './new-packs';
import { PublicPackCard } from './pack-card';
import { SectionHeading } from './section-heading';

const ON_STAGE = 7;
const SHELF_BAG = 148;

/** Sahnede günün paketi başta durur, ardından en çok alınanlar gelir; kalanı rafa asılır. */
function arrange(daily: PackCard | null | undefined, packs: PackCard[]) {
  const all = [...(daily ? [daily] : []), ...packs.filter((pack) => pack.id !== daily?.id)];
  return { stage: all.slice(0, ON_STAGE), shelf: all.slice(ON_STAGE) };
}

export function DiscoverScreen() {
  const t = useStrings();
  const language = useLanguage();
  const insets = useSafeAreaInsets();
  const top = useHeaderHeight();
  const { scroll } = useScrollHeader();
  const logo = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(scroll.get(), [0, 60], [1, 0.8], 'clamp') }] }));
  const daily = useDailyPack();
  const packs = usePackFeed(null, true);
  const singles = useStickerFeed(null, true);
  const following = useFollowingFeed(true);
  // Üyelik belli olmadan reklam yeri açılmaz; üyede SDK hiç başlamaz.
  const { data: subscription } = useSubscription();
  const plus = useIsPlus();
  const ads = HAS_ADS && Boolean(subscription) && !plus;
  useTrackingAsk();

  const { stage, shelf } = arrange(daily.data?.pack, packs.data?.pages.flatMap((page) => page.items) ?? []);
  const alone = singles.data?.pages[0]?.items ?? [];
  const friends = following.data?.pages[0]?.items ?? [];

  const onStage = useRef<StageHandle>(null);
  async function refresh() {
    const before = feedPacks();
    const since = Math.min(...[packs, following].filter((list) => list.data).map((list) => list.dataUpdatedAt));
    await queryClient.invalidateQueries({ queryKey: ['feed'] }, { throwOnError: true });
    const fresh = countNew(before, feedPacks(), since);
    return () => {
      onStage.current?.next();
      if (fresh > 0) toastDone(t.newPacks(fresh));
    };
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PullRefresh top={top} scroll={scroll} onRefresh={refresh}>{(pull) => (
        <Animated.ScrollView
          {...pull} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
          {!packs.data || daily.isPending ? (
            packs.error
              ? <View style={{ paddingTop: top + 60, paddingHorizontal: gutter }}><LoadState error={packs.error} retry={packs.refetch} /></View>
              : <StageLoading />
          ) : stage.length > 0 ? (
            // Sahnedeki paketler değişince baştan kurulur; eski yırtık yenisine kalmasın.
            <PackStage ref={onStage} scroll={scroll} key={stage.map((pack) => pack.id).join()} packs={stage} dailyId={daily.data?.pack?.id} />
          ) : (
            <Empty character="kedi" face="saskin" size={190} title={t.feedEmpty} body={t.feedEmptyBody} style={{ paddingTop: top + 40, paddingBottom: 40, paddingHorizontal: gutter }}>
              <Button icon="plus" label={t.makeSticker} onPress={() => router.navigate('/create')} />
            </Empty>
          )}
          <View style={{ paddingHorizontal: gutter }}>
            <MoodCard />
            {!packs.data && !packs.error && (
              <>
                <SectionHeading>{t.everyoneTakes}</SectionHeading>
                <Shelf>{[0, 1, 2].map((i) => <BlankBag key={i} width={SHELF_BAG} />)}</Shelf>
              </>
            )}
            {shelf.length > 0 && (
              <>
                <SectionHeading onMore={() => router.push('/browse')}>{t.everyoneTakes}</SectionHeading>
                <Shelf>
                  {shelf.map((pack) => <PublicPackCard key={pack.id} pack={pack} width={SHELF_BAG} subtitle={pack.takeCount ? t.gotItShort(compact(pack.takeCount, language)) : undefined} />)}
                </Shelf>
              </>
            )}
            {ads && <View style={{ marginTop: shelf.length ? 0 : 24 }}><FeedAd slot={0} /></View>}
            {friends.length > 0 && (
              <>
                <SectionHeading onMore={() => router.push({ pathname: '/browse', params: { tab: 'following' } })}>{t.friendsMade}</SectionHeading>
                <Shelf>
                  {friends.map((pack) => <PublicPackCard key={pack.id} pack={pack} width={SHELF_BAG} subtitle={pack.owner.username ?? undefined} />)}
                </Shelf>
              </>
            )}
            {alone.length > 0 && (
              <>
                <SectionHeading onMore={() => router.push({ pathname: '/browse', params: { tab: 'singles' } })}>{t.singlesToo}</SectionHeading>
                <Scattered items={alone} />
                {ads && <FeedAd slot={100} />}
              </>
            )}
          </View>
        </Animated.ScrollView>
      )}</PullRefresh>
      <ScrollHeader
        scroll={scroll} title="" left={<Animated.View style={[{ transformOrigin: '0% 50%' }, logo]}><Logo size={30} /></Animated.View>}
        right={(
          <>
            <IconButton name="search" label={t.search} background="rgba(20,20,22,0.55)" onPress={() => router.push('/search')} />
            <BellButton />
          </>
        )}
      />
    </View>
  );
}
