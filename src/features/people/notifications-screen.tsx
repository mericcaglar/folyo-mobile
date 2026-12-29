import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { LoadState } from '@/features/discover/load-state';
import { FALLBACK_COLOR } from '@/features/discover/pack-card';
import { CHARACTERS } from '@/shared/characters';
import { ago, dayGroup } from '@/shared/format';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, gutter, mix } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Empty } from '@/shared/ui/empty';
import { IconButton, text, Title } from '@/shared/ui/primitives';
import { PullRefresh } from '@/shared/ui/pull-refresh';
import { ScrollHeader, Shrinking, useScrollHeader } from '@/shared/ui/scroll-header';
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

  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  // Gün başlıkları da satırdır; liste onları üstte tutar.
  const rows = items.flatMap((item, i) => {
    const group = dayGroup(item.createdAt);
    return i === 0 || dayGroup(items[i - 1].createdAt) !== group ? [group, item] : [item];
  });
  const { scroll } = useScrollHeader();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollHeader inline scroll={scroll} title={t.whatHappened} left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} />
      <PullRefresh scroll={scroll} onRefresh={() => list.refetch({ throwOnError: true })}>{(pull) => (
      <Animated.FlatList
        {...pull}
        data={rows} stickyHeaderIndices={rows.flatMap((row, i) => (typeof row === 'string' ? [i + 1] : []))}
        keyExtractor={(row) => (typeof row === 'string' ? row : row.id)} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40, flexGrow: 1 }}
        ListHeaderComponent={<Shrinking scroll={scroll}><Title size={32} style={{ paddingHorizontal: gutter, marginVertical: 8 }}>{t.whatHappened}</Title></Shrinking>}
        renderItem={({ item: row }) => (typeof row === 'string'
          ? <Text accessibilityRole="header" style={styles.group}>{t.dayGroups[row]}</Text>
          : <View style={{ paddingHorizontal: gutter }}><NotificationRow item={row} /></View>)}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) list.fetchNextPage();
        }}
        ListEmptyComponent={loaded
          ? <Empty character="kedi" face="uykulu" title={t.nothingYet} body={t.nothingYetBody} style={{ flex: 1 }} />
          : <LoadState error={list.error} retry={list.refetch} />}
      />
      )}</PullRefresh>
    </View>
  );
}

/** Bildirimin kendi yüzü: aynı bildirim hep aynı karakterle gelir. */
function faceOf({ id, type }: Notification) {
  if (type === 'ai_done' || type === 'ai_failed') return { id: 'avokado', face: type === 'ai_done' ? 'gulen' : 'aglayan' } as const;
  const seed = Array.from(id).reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return { id: CHARACTERS[seed % CHARACTERS.length].id, face: 'asik' } as const;
}

function NotificationRow({ item }: { item: Notification }) {
  const language = useLanguage();
  const target = notificationTarget({ type: item.type, packId: item.packId, username: item.actor?.username, jobId: item.jobId });
  return (
    <Touch disabled={!target} accessibilityLabel={`${item.title}. ${item.body}`} onPress={() => target && router.push(target)} style={[styles.row, continuous, !item.read && { backgroundColor: colors.surface2 }]}>
      {item.actor
        ? <Avatar url={item.actor.avatarUrl} name={item.actor.username} size={58} />
        : <View style={[styles.icon, continuous, { backgroundColor: mix(item.packColor ?? FALLBACK_COLOR, '#000000', 0.38) }]}><Character {...faceOf(item)} size={52} /></View>}
      <View style={{ flex: 1 }}>
        <Text style={text.strong}>{item.title}</Text>
        <Text style={[text.small, { fontSize: 14, marginTop: 2 }]}>{item.body}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 6 }}>
        <Text style={text.small}>{ago(item.createdAt, language)}</Text>
        {!item.read && <View style={styles.dot} />}
      </View>
    </Touch>
  );
}

const styles = StyleSheet.create({
  group: { color: '#C9C9D0', fontSize: 16, fontWeight: '700', paddingVertical: 10, paddingHorizontal: gutter, backgroundColor: colors.background },
  row: { borderRadius: 24, backgroundColor: colors.surface, padding: 11, paddingRight: 14, marginBottom: 9, flexDirection: 'row', alignItems: 'center', gap: 13 },
  icon: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FF3B5C' },
});
