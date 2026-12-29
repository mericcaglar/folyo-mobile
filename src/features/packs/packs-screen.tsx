import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Rect } from 'react-native-svg';

import { useQuota } from '@/features/ai/api';
import { useYearlyOffer } from '@/features/plus/prompts';
import { changedSinceWhatsApp } from '@/features/send/targets';
import { useStrings } from '@/shared/i18n';
import { colors, continuous, fonts, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { BAG_RATIO, FoilBag } from '@/shared/ui/foil-bag';
import { Glow } from '@/shared/ui/glow';
import { Icon } from '@/shared/ui/icon';
import { Floating } from '@/shared/ui/living';
import { Body, Button, IconButton, Title } from '@/shared/ui/primitives';
import { pairUp, RailRow, useHangingWidth, useSway } from '@/shared/ui/rail';
import { ScrollHeader, Shrinking, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { Touch } from '@/shared/ui/touch';
import { coverOf, MIN_STICKERS, type Pack, usePacks } from './store';

const WARNING = '#FFD23F';
type Tag = { label: string; warning?: boolean };

/** Poşetin altına iliştirilmiş etiket. */
function PackTag({ label, warning, turn }: Tag & { turn: number }) {
  return (
    <View style={[styles.tag, { transform: [{ rotate: `${turn}deg` }] }, warning && { backgroundColor: WARNING }]}>
      <View style={[styles.dot, { backgroundColor: warning ? colors.background : '#1FAF4B' }]} />
      <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={styles.tagText}>{label}</Text>
    </View>
  );
}

/** Rafta boş duran yer. */
function NewPack({ width }: { width: number }) {
  const t = useStrings();
  const height = Math.round(width * BAG_RATIO);
  return (
    <Touch accessibilityLabel={t.newPack} onPress={() => router.navigate('/create')} style={{ width, height, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Rect x={2} y={2} width={width - 4} height={height - 4} rx={3} fill="#1A1A1D" stroke="#77777F" strokeWidth={2.5} strokeDasharray="11 8" />
        <Line x1={4} x2={width - 4} y1={21} y2={21} stroke="#77777F" strokeWidth={1.6} strokeDasharray="3 4" />
        <Line x1={4} x2={width - 4} y1={height - 21} y2={height - 21} stroke="#77777F" strokeWidth={1.6} strokeDasharray="3 4" />
      </Svg>
      <Icon name="plus" size={36} weight={2.6} />
      <Text maxFontSizeMultiplier={1.2} style={styles.newText}>{t.newPack}</Text>
    </Touch>
  );
}

function AiBanner() {
  const t = useStrings();
  const next = useQuota().data?.next;
  return (
    <Touch onPress={() => router.push('/ai')} style={[styles.ai, continuous]}>
      <View style={StyleSheet.absoluteFill}><Glow color="#8FD13F" opacity={0.75} y="40%" /></View>
      <View style={{ flex: 1, gap: 5 }}>
        <Text maxFontSizeMultiplier={1.1} style={styles.aiTitle}>{t.aiBanner}</Text>
        {next?.source === 'free' ? <Text maxFontSizeMultiplier={1.2} style={styles.aiBody}>{t.aiStickersFree(next.stickers)}</Text> : null}
      </View>
      <Character id="avokado" face="kahkaha" size={124} style={{ marginRight: -6 }} />
    </Touch>
  );
}

export function PacksScreen() {
  const t = useStrings();
  useYearlyOffer();
  const insets = useSafeAreaInsets();
  const top = useHeaderHeight();
  const { scroll, onScroll } = useScrollHeader();
  const sway = useSway(scroll);
  const width = useHangingWidth();
  const packs = usePacks((s) => s.packs);
  /** Etikette tek şey yazar: önce eksik, sonra sohbetteki hali, sonra Keşfet. */
  function tag(pack: Pack): Tag | undefined {
    const missing = MIN_STICKERS - pack.stickers.length;
    if (missing > 0) return { label: t.missing(missing), warning: true };
    if (changedSinceWhatsApp(pack) > 0) return { label: t.whatsAppOld, warning: true };
    if (pack.inWhatsApp) return { label: t.onWhatsApp };
    if (pack.inTelegram) return { label: t.onTelegram };
    if (pack.published) return { label: t.onDiscover };
  }
  const hung = [
    ...packs.map((pack, i) => {
      const note = tag(pack);
      return (
        <View key={pack.id}>
          <Touch accessibilityLabel={[pack.name, note?.label ?? t.stickers(pack.stickers.length)].join(', ')} onPress={() => router.push({ pathname: '/pack/[id]', params: { id: pack.id } })}>
            <FoilBag width={width} color={pack.color} title={pack.name} subtitle={note ? undefined : t.stickers(pack.stickers.length)} cover={coverOf(pack.stickers[0])} />
            {note && <View style={styles.tagPlace}><PackTag {...note} turn={i % 2 ? 3 : -3} /></View>}
          </Touch>
          <Touch accessibilityLabel={`${pack.name}, ${t.packMenu}`} onPress={() => router.push({ pathname: '/pack/menu', params: { id: pack.id } })} style={styles.menu}>
            <View style={styles.menuDot}><Icon name="more" size={18} weight={3} /></View>
          </Touch>
        </View>
      );
    }),
    <NewPack key="new" width={width} />,
  ];
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ flexGrow: 1, paddingTop: top, paddingBottom: insets.bottom + 100 }}>
        <View style={{ paddingHorizontal: gutter, marginBottom: 16 }}>
          <Shrinking scroll={scroll} from="0%"><Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={styles.title}>{t.myPacks}</Text></Shrinking>
        </View>
        {packs.length === 0 ? (
          <View style={styles.empty}>
            <Floating><Character id="koala" face="uykulu" size={230} /></Floating>
            <Title size={24} style={{ textAlign: 'center' }}>{t.emptyPacks}</Title>
            <Body style={{ textAlign: 'center', marginBottom: 12 }}>{t.emptyPacksBody}</Body>
            <Button icon="plus" label={t.makeSticker} onPress={() => router.navigate('/create')} style={{ alignSelf: 'stretch' }} />
          </View>
        ) : (
          <>
            {pairUp(hung).map((pair) => <RailRow key={pair[0].key} sway={sway} width={width}>{pair}</RailRow>)}
            <AiBanner />
          </>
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
  title: { fontFamily: fonts.display, color: colors.text, fontSize: 44, lineHeight: 52, letterSpacing: -3.3 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: gutter },
  tagPlace: { position: 'absolute', left: -4, right: -4, bottom: -12, alignItems: 'center' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 30, paddingHorizontal: 12, borderRadius: 9, backgroundColor: colors.text, boxShadow: '0 5px 9px rgba(0,0,0,0.4)' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  tagText: { flexShrink: 1, color: colors.background, fontSize: 13, fontWeight: '700' },
  menu: { position: 'absolute', right: -4, top: 14, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  menuDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(15,15,17,0.55)', alignItems: 'center', justifyContent: 'center' },
  newText: { color: colors.text, fontSize: 16, fontWeight: '700' },
  ai: { minHeight: 116, marginHorizontal: gutter, marginTop: 8, borderRadius: 32, overflow: 'hidden', backgroundColor: '#1D2B12', flexDirection: 'row', alignItems: 'center', paddingLeft: 20 },
  aiTitle: { fontFamily: fonts.heading, color: colors.text, fontSize: 18, lineHeight: 22, letterSpacing: -0.9 },
  aiBody: { color: '#DDEBCB', fontSize: 14, fontWeight: '600' },
});
