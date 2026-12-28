import { Image } from 'expo-image';
import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Icon } from '@/shared/ui/icon';
import { Touch } from '@/shared/ui/touch';
import { type SingleSticker, useSinglesOf } from './api';

/** Tek sticker. Dokununca paketi değil kendisi açılır. */
export function SingleCard({ sticker, size }: { sticker: SingleSticker; size: number }) {
  return (
    <Touch
      accessibilityLabel={sticker.label ?? sticker.emojis.join(' ')}
      onPress={() => router.push({ pathname: '/sticker', params: { sticker: sticker.id, remote: sticker.pack.id, alone: '1' } })}
      style={[styles.card, continuous, { width: size, height: size }]}>
      {/* Küçük resim durağandır; hareketlinin kendisi gösterilir. */}
      <Image source={{ uri: sticker.animated ? sticker.url : sticker.thumbUrl }} contentFit="contain" transition={120} style={{ width: size * 0.8, height: size * 0.8 }} />
      {sticker.audioUrl && <View style={styles.sound}><Icon name="sound" size={14} /></View>}
    </Touch>
  );
}

/** Kişinin paketsiz paylaştıkları, yan yana. Yoksa yer kaplamaz. */
export function SinglesRow({ username }: { username: string }) {
  const t = useStrings();
  const singles = useSinglesOf(username);
  const items = singles.data?.pages.flatMap((page) => page.items) ?? [];
  if (!items.length) return null;
  return (
    <View style={{ alignSelf: 'stretch', marginTop: 24 }}>
      <Text accessibilityRole="header" style={styles.heading}>{t.singles}</Text>
      <FlatList
        horizontal data={items} keyExtractor={(item) => item.id} showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -gutter }} contentContainerStyle={{ gap: 9, paddingHorizontal: gutter }}
        renderItem={({ item }) => <SingleCard sticker={item} size={112} />}
        onEndReached={() => {
          if (singles.hasNextPage && !singles.isFetchingNextPage) singles.fetchNextPage();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  sound: { position: 'absolute', right: 8, top: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(15,15,17,0.72)', alignItems: 'center', justifyContent: 'center' },
  heading: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 12 },
});
