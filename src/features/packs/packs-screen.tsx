import { router } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Character } from '@/shared/ui/character';
import { BAG_RATIO, FoilBag } from '@/shared/ui/foil-bag';
import { Touch } from '@/shared/ui/touch';
import { Body, Button, IconButton, Title } from '@/shared/ui/primitives';
import { Floating } from '@/shared/ui/living';
import { ScrollHeader, Shrinking, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { useStrings } from '@/shared/i18n';
import { stickerUri } from '@/shared/files';
import { MIN_STICKERS, type Pack, usePacks } from '@/features/packs/store';
import { useYearlyOffer } from '@/features/plus/prompts';
import { changedSinceWhatsApp } from '@/features/send/targets';
import { Icon } from '@/shared/ui/icon';
import { colors, continuous, gutter } from '@/shared/theme';

const WARNING = '#FFD23F';

export function PacksScreen() {
  const t = useStrings();
  useYearlyOffer();
  const insets = useSafeAreaInsets();
  const top = useHeaderHeight();
  const { scroll, onScroll } = useScrollHeader();
  const { width } = useWindowDimensions();
  const packs = usePacks((s) => s.packs);
  /** Paketin altında tek şey yazar: önce eksik, sonra WhatsApp'taki hali. */
  function status(pack: Pack): { label: string; color?: string } {
    const missing = MIN_STICKERS - pack.stickers.length;
    if (missing > 0) return { label: t.missing(missing), color: WARNING };
    if (changedSinceWhatsApp(pack) > 0) return { label: t.whatsAppOld, color: WARNING };
    if (pack.inWhatsApp) return { label: t.onWhatsApp, color: colors.success };
    return { label: t.stickers(pack.stickers.length) };
  }
  const column = (width - gutter * 2 - 12) / 2;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
    <Animated.ScrollView
      onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ flexGrow: 1, paddingTop: top, paddingHorizontal: gutter, paddingBottom: insets.bottom + 90 }}>
      <Shrinking scroll={scroll}><Title size={32}>{t.myPacks}</Title></Shrinking>
      {packs.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <Floating><Character id="koala" face="uykulu" size={230} /></Floating>
          <Title size={24} style={{ textAlign: 'center' }}>{t.emptyPacks}</Title>
          <Body style={{ textAlign: 'center', marginBottom: 12 }}>{t.emptyPacksBody}</Body>
          <Button icon="plus" label={t.makeSticker} onPress={() => router.navigate('/create')} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 18, marginTop: 20 }}>
          {packs.map((pack) => {
            const { label, color } = status(pack);
            return (
              <View key={pack.id}>
                <Touch accessibilityLabel={`${pack.name}, ${label}`} onPress={() => router.push({ pathname: '/pack/[id]', params: { id: pack.id } })} style={{ alignItems: 'center' }}>
                  <FoilBag width={column} color={pack.color} title={pack.name} image={pack.stickers[0] && { uri: stickerUri(pack.stickers[0].file) }} />
                  <View style={styles.status}>
                    {color && <View style={[styles.dot, { backgroundColor: color }]} />}
                    <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.statusText, color === WARNING && { color }]}>{label}</Text>
                  </View>
                </Touch>
                <Touch accessibilityLabel={`${pack.name}, ${t.packMenu}`} onPress={() => router.push({ pathname: '/pack/menu', params: { id: pack.id } })} style={styles.menu}>
                  <View style={styles.menuDot}><Icon name="more" size={18} weight={3} /></View>
                </Touch>
              </View>
            );
          })}
          <Touch onPress={() => router.navigate('/create')} style={[styles.add, continuous, { width: column, height: column * BAG_RATIO }]}>
            <Icon name="plus" size={28} />
            <Text maxFontSizeMultiplier={1.3} style={styles.addText}>{t.newPack}</Text>
          </Touch>
        </View>
      )}
    </Animated.ScrollView>
    <ScrollHeader
      scroll={scroll} title={t.myPacks}
      left={<IconButton name="search" label={t.search} onPress={() => router.push('/search')} />}
      right={<IconButton name="sliders" label={t.settings} onPress={() => router.push('/settings')} />}
    />
    </View>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 9, minHeight: 20 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { color: colors.text, fontSize: 14, fontWeight: '600', flexShrink: 1 },
  menu: { position: 'absolute', right: -2, top: 14, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  menuDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(15,15,17,0.55)', alignItems: 'center', justifyContent: 'center' },
  add: { borderRadius: 26, borderWidth: 2, borderColor: colors.surface3, alignItems: 'center', justifyContent: 'center', gap: 9 },
  addText: { color: colors.text, fontSize: 15, fontWeight: '700' },
});
