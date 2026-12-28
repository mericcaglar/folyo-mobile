import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { stickerUri } from '@/shared/files';
import { useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { isOwn, MIN_STICKERS, usePacks } from './store';

export function PackScreen() {
  const t = useStrings();
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === id));
  const cell = (useWindowDimensions().width - gutter * 2 - 20) / 3;
  if (!pack) return <Screen><TopBar left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} /></Screen>;
  const missing = MIN_STICKERS - pack.stickers.length;
  return (
    <Screen>
      <TopBar
        left={<IconButton name="back" label={t.back} onPress={() => router.back()} />}
        right={<IconButton name="trash" label={t.deletePack} onPress={() => router.push({ pathname: '/pack/delete', params: { id } })} />}
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 16 }}>
        <Title size={30}>{pack.name}</Title>
        <Body style={{ marginTop: 6, marginBottom: 18 }}>{missing > 0 ? t.missing(missing) : t.stickers(pack.stickers.length)}</Body>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {pack.stickers.map((s) => (
            <View key={s.id} style={[{ width: cell, height: cell, borderRadius: 24, backgroundColor: colors.surface, padding: 8 }, continuous]}>
              <Image source={{ uri: stickerUri(s.file) }} accessibilityLabel={s.emojis.join(' ')} contentFit="contain" style={{ flex: 1 }} />
            </View>
          ))}
        </View>
      </ScrollView>
      {isOwn(pack) && (
        <Button tone="plain" label={pack.published ? t.discoverStatus : t.postIt} disabled={missing > 0} onPress={() => router.push({ pathname: '/publish/[id]', params: { id } })} />
      )}
      <Button icon="chat" label={t.addToChat} disabled={missing > 0} onPress={() => router.push({ pathname: '/send', params: { id } })} />
    </Screen>
  );
}
