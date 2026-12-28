import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { LoadState } from '@/features/discover/load-state';
import { FALLBACK_COLOR } from '@/features/discover/pack-card';
import { ago } from '@/shared/format';
import { useLanguage, useStrings } from '@/shared/i18n';
import { continuous } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Empty } from '@/shared/ui/empty';
import { IconButton, text, TopBar } from '@/shared/ui/primitives';
import { PullRefresh } from '@/shared/ui/pull-refresh';
import { Screen } from '@/shared/ui/screen';
import { Touch } from '@/shared/ui/touch';
import { markNotificationsRead, type Notification, useNotifications } from './api';
import { Avatar } from './avatar';
import { notificationTarget } from './notification-target';

export function NotificationsScreen() {
  const t = useStrings();
  const list = useNotifications();
  const loaded = Boolean(list.data);

  useEffect(() => {
    if (loaded) markNotificationsRead().catch(() => {});
  }, [loaded]);

  return (
    <Screen style={{ paddingBottom: 0 }}>
      <TopBar left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} title={t.whatHappened} />
      <PullRefresh onRefresh={() => list.refetch()}>{(pull) => (
      <Animated.FlatList
        {...pull}
        data={list.data?.pages.flatMap((page) => page.items) ?? []}
        keyExtractor={(item) => item.id} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 14, flexGrow: 1 }}
        renderItem={({ item }) => <NotificationRow item={item} />}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) list.fetchNextPage();
        }}
        ListEmptyComponent={loaded
          ? <Empty character="kedi" face="uykulu" title={t.nothingYet} body={t.nothingYetBody} style={{ flex: 1 }} />
          : <LoadState error={list.error} retry={list.refetch} />}
      />
      )}</PullRefresh>
    </Screen>
  );
}

function NotificationRow({ item }: { item: Notification }) {
  const language = useLanguage();
  const target = notificationTarget({ type: item.type, packId: item.packId, username: item.actor?.username });
  return (
    <Touch disabled={!target} accessibilityLabel={`${item.title}. ${item.body}`} onPress={() => target && router.push(target)} style={styles.row}>
      {item.actor
        ? <Avatar url={item.actor.avatarUrl} name={item.actor.username} size={50} />
        : <View style={[styles.icon, continuous, { backgroundColor: item.packColor ?? FALLBACK_COLOR }]}><Character id="kedi" face="gulen" size={42} /></View>}
      <View style={{ flex: 1 }}>
        <Text style={text.strong}>{item.title}</Text>
        <Text style={text.small}>{item.body}</Text>
      </View>
      <Text style={text.small}>{ago(item.createdAt, language)}</Text>
      {!item.read && <View style={styles.dot} />}
    </Touch>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 13 },
  icon: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#FF3B5C' },
});
