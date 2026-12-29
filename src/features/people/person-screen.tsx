import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlankGrid } from '@/features/discover/blank-bag';
import { LoadState } from '@/features/discover/load-state';
import { packSize, PublicPackCard } from '@/features/discover/pack-card';
import { SinglesRow } from '@/features/discover/single-card';
import { errorCode } from '@/shared/api/errors';
import { queryClient } from '@/shared/api/query';
import { FOILS } from '@/shared/foils';
import { useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { Empty } from '@/shared/ui/empty';
import { Glow } from '@/shared/ui/glow';
import { IconButton } from '@/shared/ui/primitives';
import { PullRefresh } from '@/shared/ui/pull-refresh';
import { pairUp, RailRow, useHangingWidth, useSway } from '@/shared/ui/rail';
import { FadingHead, ScrollHeader, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { useProfile, useProfilePacks } from './api';
import { Avatar } from './avatar';
import { FollowButton } from './follow-button';
import { foilOf, MemberCard } from './member-card';

const HEAD = 250;

export function PersonScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const top = useHeaderHeight();
  const { scroll } = useScrollHeader();
  const sway = useSway(scroll);
  const bag = useHangingWidth();
  const { username } = useLocalSearchParams<{ username: string }>();
  const { data: person, error, refetch } = useProfile(username);
  const packs = useProfilePacks(username);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {!person ? (
        <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: gutter }}>
          {errorCode(error) === 'user_not_found'
            ? <Empty character="hayalet" face="saskin" title={t.personGone} />
            : <LoadState error={error} retry={refetch} />}
        </View>
      ) : (
        <PullRefresh top={top} scroll={scroll} onRefresh={() => Promise.all([queryClient.invalidateQueries({ queryKey: ['person', username] }, { throwOnError: true }), queryClient.invalidateQueries({ queryKey: ['singles', username] }, { throwOnError: true })])}>{(pull) => (
        <Animated.FlatList
          {...pull}
          data={pairUp(packs.data?.pages.flatMap((page) => page.items) ?? [])}
          keyExtractor={([first]) => first.id} showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={{ paddingTop: top, paddingBottom: insets.bottom + 24 }}
          renderItem={({ item }) => (
            <RailRow sway={sway} width={bag}>{item.map((pack) => <PublicPackCard key={pack.id} pack={pack} width={bag} subtitle={packSize(pack, t)} />)}</RailRow>
          )}
          onEndReached={() => {
            if (packs.hasNextPage && !packs.isFetchingNextPage) packs.fetchNextPage();
          }}
          ListFooterComponent={packs.isFetchingNextPage ? <ActivityIndicator color={colors.textSecondary} /> : undefined}
          ListEmptyComponent={packs.data
            ? <Empty character="hayalet" face="uykulu" size={120} titleSize={20} title={t.noPublicPacks} style={{ paddingVertical: 24 }} />
            : <LoadState error={packs.error} retry={packs.refetch} waiting={<BlankGrid width={bag} gap={22} />} />}
          ListHeaderComponent={
            <View style={{ alignItems: 'center', paddingHorizontal: gutter, paddingBottom: 30 }}>
              <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -top, height }}><Glow color={FOILS[foilOf(person.username)].color} opacity={0.5} y="24%" /></View>
              <FadingHead scroll={scroll} travel={HEAD}>
                <MemberCard
                  title={`@${person.username}`} bio={person.bio} foil={foilOf(person.username)} username={person.username} number={person.memberNumber}
                  picture={<Avatar bare url={person.avatarUrl} name={person.username} size={196} />}
                  stats={[{ value: person.takeCount, label: t.statTaken }, { value: person.followerCount, label: t.statFollowers }, { value: person.packCount, label: t.statPacks }]}
                />
              </FadingHead>
              <FollowButton username={person.username} following={person.following} style={{ width: 220, minHeight: 48, marginTop: 22 }} />
              <SinglesRow username={person.username} />
            </View>
          }
        />
        )}</PullRefresh>
      )}
      <ScrollHeader
        travel={HEAD} scroll={scroll} title={person ? `@${person.username}` : ''} icon={person && <Avatar url={person.avatarUrl} name={person.username} size={34} />}
        left={<IconButton name="back" label={t.back} background="rgba(20,20,22,0.55)" onPress={() => router.back()} />}
        right={person && !person.isMe && <IconButton name="more" label={t.more} background="rgba(20,20,22,0.55)" onPress={() => router.push({ pathname: '/u/menu', params: { username, id: person.id } })} />}
      />
    </View>
  );
}
