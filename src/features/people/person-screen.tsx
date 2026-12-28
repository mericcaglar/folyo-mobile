import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadState } from '@/features/discover/load-state';
import { PublicPackCard } from '@/features/discover/pack-card';
import { SinglesRow } from '@/features/discover/single-card';
import { errorCode } from '@/shared/api/errors';
import { useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { Empty } from '@/shared/ui/empty';
import { Glow } from '@/shared/ui/glow';
import { Body, IconButton, Title } from '@/shared/ui/primitives';
import { ScrollHeader, Shrinking, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { useProfile, useProfilePacks } from './api';
import { Avatar } from './avatar';
import { FollowButton } from './follow-button';
import { Stats } from './stats';

export function PersonScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const top = useHeaderHeight();
  const { scroll, onScroll } = useScrollHeader();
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
        <Animated.FlatList
          onScroll={onScroll} scrollEventThrottle={16}
          data={packs.data?.pages.flatMap((page) => page.items) ?? []}
          numColumns={2} keyExtractor={(pack) => pack.id} showsVerticalScrollIndicator={false}
          columnWrapperStyle={{ gap: 12, marginBottom: 16 }}
          contentContainerStyle={{ paddingTop: top, paddingHorizontal: gutter, paddingBottom: insets.bottom + 24 }}
          renderItem={({ item }) => <PublicPackCard pack={item} width={(width - gutter * 2 - 12) / 2} />}
          onEndReached={() => {
            if (packs.hasNextPage && !packs.isFetchingNextPage) packs.fetchNextPage();
          }}
          ListFooterComponent={packs.isFetchingNextPage ? <ActivityIndicator color={colors.textSecondary} /> : undefined}
          ListEmptyComponent={packs.data
            ? <Empty character="hayalet" face="uykulu" size={120} titleSize={20} title={t.noPublicPacks} style={{ paddingVertical: 24 }} />
            : <LoadState error={packs.error} retry={packs.refetch} />}
          ListHeaderComponent={
            <View style={{ alignItems: 'center', paddingBottom: 22 }}>
              <View pointerEvents="none" style={{ position: 'absolute', left: -gutter, right: -gutter, top: -top, height }}><Glow color="#2CA8D9" opacity={0.45} y="16%" /></View>
              <Shrinking scroll={scroll}>
              <View style={{ alignItems: 'center', marginTop: -30 }}>
              <Avatar url={person.avatarUrl} name={person.username} size={124} />
              <Title size={26} style={{ marginTop: 12 }}>@{person.username}</Title>
              {person.bio && <Body style={{ textAlign: 'center', marginTop: 6 }}>{person.bio}</Body>}
              </View>
              </Shrinking>
              <Stats items={[
                { value: person.takeCount, label: t.statTaken }, { value: person.followerCount, label: t.statFollowers }, { value: person.packCount, label: t.statPacks },
              ]} />
              <FollowButton username={person.username} following={person.following} style={{ alignSelf: 'stretch', minHeight: 52 }} />
              <SinglesRow username={person.username} />
            </View>
          }
        />
      )}
      <ScrollHeader
        scroll={scroll} title={person ? `@${person.username}` : ''} icon={person && <Avatar url={person.avatarUrl} name={person.username} size={34} />}
        left={<IconButton name="back" label={t.back} onPress={() => router.back()} />}
        right={person && !person.isMe && <IconButton name="more" label={t.more} onPress={() => router.push({ pathname: '/u/menu', params: { username, id: person.id } })} />}
      />
    </View>
  );
}
