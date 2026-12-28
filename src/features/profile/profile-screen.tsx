import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSignInPrompt } from '@/features/account/sign-in-prompt';
import { useMe, useProfilePacks, useUnreadCount } from '@/features/people/api';
import { Avatar } from '@/features/people/avatar';
import { Stats } from '@/features/people/stats';
import { PublicPackCard } from '@/features/discover/pack-card';
import { usePacks } from '@/features/packs/store';
import { queryClient } from '@/shared/api/query';
import { useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { PullRefresh } from '@/shared/ui/pull-refresh';
import { Body, Button, IconButton, Title } from '@/shared/ui/primitives';

export function ProfileScreen() {
  const t = useStrings();
  useSignInPrompt();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data: me } = useMe();
  const unread = useUnreadCount().data?.count ?? 0;
  const packs = usePacks((s) => s.packs);
  const username = me?.username ?? null;
  const published = useProfilePacks(username ?? '', username !== null);
  const stickerCount = packs.reduce((sum, p) => sum + (p.from ? 0 : p.stickers.length), 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Glow color="#3A6B2A" opacity={0.5} y="14%" />
      <PullRefresh top={insets.top} onRefresh={() => Promise.all([queryClient.invalidateQueries({ queryKey: ['me'] }), queryClient.invalidateQueries({ queryKey: ['person'] }), queryClient.invalidateQueries({ queryKey: ['notifications'] })])}>{(pull) => (
      <Animated.FlatList
        {...pull}
        data={published.data?.pages.flatMap((page) => page.items) ?? []}
        numColumns={2} keyExtractor={(pack) => pack.id} showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingTop: insets.top + 6, paddingHorizontal: gutter, paddingBottom: insets.bottom + 90 }}
        columnWrapperStyle={{ gap: 12, marginBottom: 16 }}
        renderItem={({ item }) => <PublicPackCard pack={item} width={(width - gutter * 2 - 12) / 2} />}
        onEndReached={() => {
          if (published.hasNextPage && !published.isFetchingNextPage) published.fetchNextPage();
        }}
        ListHeaderComponent={
          <View style={{ paddingBottom: 22 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <IconButton name="bell" label={unread ? t.unreadNotifications(unread) : t.notifications} onPress={() => router.push('/notifications')} />
                {unread > 0 && <View pointerEvents="none" style={{ position: 'absolute', right: 0, top: 0, width: 13, height: 13, borderRadius: 7, backgroundColor: '#FF3B5C', borderWidth: 2, borderColor: colors.background }} />}
              </View>
              <IconButton name="gear" label={t.settings} onPress={() => router.push('/settings')} />
            </View>
            <View style={{ alignItems: 'center', gap: 6 }}>
              {username
                ? <Avatar url={me!.avatarUrl} name={username} size={124} />
                : <View style={{ width: 124, height: 124, borderRadius: 62, backgroundColor: '#3A6B2A', alignItems: 'center', justifyContent: 'center' }}><Character id="uzayli" face="havali" size={104} /></View>}
              <Title size={26} style={{ marginTop: 8 }}>{username ? `@${username}` : t.guest}</Title>
              <Body style={{ textAlign: 'center' }}>{username ? me!.bio ?? t.stickers(stickerCount) : t.guestBody}</Body>
            </View>
            <Stats items={username
              ? [{ value: me!.takeCount, label: t.statTaken }, { value: me!.followerCount, label: t.statFollowers }, { value: me!.followingCount, label: t.statFollowing }]
              : [{ value: stickerCount, label: t.statStickers }, { value: packs.length, label: t.statPacks }, { value: me?.followingCount ?? 0, label: t.statFollowing }]}
            />
            {username
              ? <Button tone="secondary" label={t.editProfile} onPress={() => router.push('/settings/profile')} />
              : <Button tone="secondary" icon="user" label={t.pickName} onPress={() => router.push('/account')} />}
          </View>
        }
      />
      )}</PullRefresh>
    </View>
  );
}
