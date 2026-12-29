import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSignInPrompt } from '@/features/account/sign-in-prompt';
import { packSize, PublicPackCard } from '@/features/discover/pack-card';
import { SinglesRow } from '@/features/discover/single-card';
import { usePacks } from '@/features/packs/store';
import { useMe, useProfilePacks } from '@/features/people/api';
import { Avatar } from '@/features/people/avatar';
import { BellButton } from '@/features/people/bell-button';
import { foilOf, MemberCard } from '@/features/people/member-card';
import { queryClient } from '@/shared/api/query';
import { FOILS } from '@/shared/foils';
import { useStrings } from '@/shared/i18n';
import { inviteUrl } from '@/shared/links';
import { colors, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Button, IconButton } from '@/shared/ui/primitives';
import { PullRefresh } from '@/shared/ui/pull-refresh';
import { pairUp, RailRow, useHangingWidth, useSway } from '@/shared/ui/rail';
import { FadingHead, ScrollHeader, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';

const HEAD = 250;

export function ProfileScreen() {
  const t = useStrings();
  useSignInPrompt();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const top = useHeaderHeight();
  const { scroll } = useScrollHeader();
  const sway = useSway(scroll);
  const bag = useHangingWidth();
  const { data: me } = useMe();
  const packs = usePacks((s) => s.packs);
  const username = me?.username ?? null;
  const published = useProfilePacks(username ?? '', username !== null);
  const stickerCount = packs.reduce((sum, p) => sum + (p.from ? 0 : p.stickers.filter((s) => !s.origin).length), 0);
  const foil = username ? foilOf(username) : 'indigo';

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PullRefresh top={top} scroll={scroll} onRefresh={() => Promise.all(['me', 'person', 'singles', 'notifications'].map((key) => queryClient.invalidateQueries({ queryKey: [key] }, { throwOnError: true })))}>{(pull) => (
      <Animated.FlatList
        {...pull}
        data={pairUp(published.data?.pages.flatMap((page) => page.items) ?? [])}
        keyExtractor={([first]) => first.id} showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingTop: top, paddingBottom: insets.bottom + 90 }}
        renderItem={({ item }) => (
          <RailRow sway={sway} width={bag}>{item.map((pack) => <PublicPackCard key={pack.id} pack={pack} width={bag} subtitle={packSize(pack, t)} />)}</RailRow>
        )}
        onEndReached={() => {
          if (published.hasNextPage && !published.isFetchingNextPage) published.fetchNextPage();
        }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: gutter, paddingBottom: 30 }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -top, height }}><Glow color={FOILS[foil].color} opacity={0.5} y="24%" /></View>
            <FadingHead scroll={scroll} travel={HEAD}>
              {/* Ad sonradan gelince kart baştan kurulur, yine dönerek girer. */}
              <MemberCard
                key={username}
                title={username ? `@${username}` : t.guest} bio={username ? me!.bio : t.guestBody} foil={foil} username={username} number={me?.memberNumber}
                picture={username ? <Avatar bare url={me!.avatarUrl} name={username} size={196} /> : <Character id="uzayli" face="havali" size={196} />}
                stats={username
                  ? [{ value: me!.takeCount, label: t.statTaken }, { value: me!.followerCount, label: t.statFollowers }, { value: me!.followingCount, label: t.statFollowing }]
                  : [{ value: stickerCount, label: t.statStickers }, { value: packs.length, label: t.statPacks }, { value: me?.followingCount ?? 0, label: t.statFollowing }]}
              />
            </FadingHead>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 22 }}>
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
        travel={HEAD} scroll={scroll} title={username ? `@${username}` : t.guest} left={<BellButton />}
        icon={username ? <Avatar url={me!.avatarUrl} name={username} size={34} /> : <Character id="uzayli" face="havali" size={34} />}
        right={<IconButton name="sliders" label={t.settings} background="rgba(20,20,22,0.55)" onPress={() => router.push('/settings')} />}
      />
    </View>
  );
}

const styles = { pill: { minHeight: 46, paddingHorizontal: 20 } } as const;
