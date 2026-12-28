import { router } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Character } from '@/shared/ui/character';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Touch } from '@/shared/ui/touch';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { useStrings } from '@/shared/i18n';
import { stickerUri } from '@/shared/files';
import { MIN_STICKERS, usePacks } from '@/features/packs/store';
import { colors, gutter } from '@/shared/theme';

export function PacksScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const packs = usePacks((s) => s.packs);
  const column = (width - gutter * 2 - 12) / 2;
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 10, paddingHorizontal: gutter, paddingBottom: insets.bottom + 90 }}>
      <Title size={32}>{t.myPacks}</Title>
      {packs.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <Character id="robot" face="saskin" size={170} />
          <Title size={24} style={{ textAlign: 'center' }}>{t.emptyPacks}</Title>
          <Body style={{ textAlign: 'center', marginBottom: 12 }}>{t.emptyPacksBody}</Body>
          <Button icon="plus" label={t.makeSticker} onPress={() => router.navigate('/create')} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 18, marginTop: 20 }}>
          {packs.map((pack) => {
            const missing = MIN_STICKERS - pack.stickers.length;
            return (
              <Touch
                key={pack.id}
                accessibilityLabel={pack.name}
                onPress={() => router.push({ pathname: '/pack/[id]', params: { id: pack.id } })}>
                <FoilBag
                  width={column}
                  color={pack.color}
                  title={pack.name}
                  subtitle={missing > 0 ? t.missing(missing) : t.stickers(pack.stickers.length)}
                  image={pack.stickers[0] && { uri: stickerUri(pack.stickers[0].file) }}
                />
              </Touch>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}
