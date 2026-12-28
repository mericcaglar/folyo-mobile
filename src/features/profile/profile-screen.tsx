import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSignInPrompt } from '@/features/account/sign-in-prompt';
import { useMe, useProfilePacks } from '@/features/people/api';
import { Avatar } from '@/features/people/avatar';
import { BellButton } from '@/features/people/bell-button';
import { Stats } from '@/features/people/stats';
import { PublicPackCard } from '@/features/discover/pack-card';
import { SinglesRow } from '@/features/discover/single-card';
import { usePacks } from '@/features/packs/store';
import { queryClient } from '@/shared/api/query';
import { useStrings } from '@/shared/i18n';
import { inviteUrl } from '@/shared/links';
import { colors, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { PullRefresh } from '@/shared/ui/pull-refresh';
import { ScrollHeader, Shrinking, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { Body, Button, IconButton, Title } from '@/shared/ui/primitives';

export function ProfileScreen() {
  const t = useStrings();
  useSignInPrompt();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const top = useHeaderHeight();
  const { scroll } = useScrollHeader();
  const { data: me } = useMe();
  const packs = usePacks((s) => s.packs);
  const username = me?.username ?? null;
  const published = useProfilePacks(username ?? '', username !== null);
  const stickerCount = packs.reduce((sum, p) => sum + (p.from ? 0 : p.stickers.filter((s) => !s.origin).length), 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PullRefresh top={top} scroll={scroll} onRefresh={() => Promise.all([queryClient.invalidateQueries({ queryKey: ['me'] }), queryClient.invalidateQueries({ queryKey: ['person'] }), queryClient.invalidateQueries({ queryKey: ['singles'] }), queryClient.invalidateQueries({ queryKey: ['notifications'] })])}>{(pull) => (
      <Animated.FlatList
        {...pull}
        data={published.data?.pages.flatMap((page) => page.items) ?? []}
        numColumns={2} keyExtractor={(pack) => pack.id} showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingTop: top, paddingHorizontal: gutter, paddingBottom: insets.bottom + 90 }}
        columnWrapperStyle={{ gap: 12, marginBottom: 16 }}
        renderItem={({ item }) => <PublicPackCard pack={item} width={(width - gutter * 2 - 12) / 2} />}
        onEndReached={() => {
          if (published.hasNextPage && !published.isFetchingNextPage) published.fetchNextPage();
        }}
        ListHeaderComponent={
          <View style={{ paddingBottom: 22 }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: -gutter, right: -gutter, top: -top, height }}><Glow color="#7A5CFF" opacity={0.4} y="16%" /></View>
            <Shrinking scroll={scroll}>
            <View style={{ alignItems: 'center', gap: 5, marginTop: -30 }}>
              {username
                ? <Avatar url={me!.avatarUrl} name={username} size={124} />
                : <View style={{ width: 124, height: 124, borderRadius: 62, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Character id="uzayli" face="havali" size={132} /></View>}
              <Title size={23} style={{ marginTop: 6 }}>{username ? `@${username}` : t.guest}</Title>
              <Body style={{ textAlign: 'center' }}>{username ? me!.bio ?? t.stickers(stickerCount) : t.guestBody}</Body>
            </View>
            </Shrinking>
            <Stats items={username
              ? [{ value: me!.takeCount, label: t.statTaken }, { value: me!.followerCount, label: t.statFollowers }, { value: me!.followingCount, label: t.statFollowing }]
              : [{ value: stickerCount, label: t.statStickers }, { value: packs.length, label: t.statPacks }, { value: me?.followingCount ?? 0, label: t.statFollowing }]}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
              {username
                ? <Button label={t.editProfile} onPress={() => router.push('/settings/profile')} style={styles.pill} />
                : <Button label={t.pickName} onPress={() => router.push('/account')} style={styles.pill} />}
              {inviteUrl ? <Button tone="secondary" background={colors.surface3} label={t.inviteFriends} onPress={() => router.push('/invite')} style={styles.pill} /> : null}
            </View>
            {username && <SinglesRow username={username} />}
          </View>
        }
      />
      )}</PullRefresh>
      <ScrollHeader
        scroll={scroll} title={username ? `@${username}` : t.guest} left={<BellButton />}
        icon={username ? <Avatar url={me!.avatarUrl} name={username} size={34} /> : <Character id="uzayli" face="havali" size={34} />}
        right={<IconButton name="sliders" label={t.settings} onPress={() => router.push('/settings')} />}
      />
    </View>
  );
}

const styles = { pill: { minHeight: 46, paddingHorizontal: 20 } } as const;
