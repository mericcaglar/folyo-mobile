import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut, LinearTransition, type SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { addedSinceWhatsApp, changedSinceWhatsApp } from '@/features/send/targets';
import { stickerUri } from '@/shared/files';
import { useStrings } from '@/shared/i18n';
import { EASE_IN_OUT, MOVE } from '@/shared/motion';
import { colors, continuous, gutter } from '@/shared/theme';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Icon } from '@/shared/ui/icon';
import { Button, IconButton, text } from '@/shared/ui/primitives';
import { Pinned, ScrollHeader, useHeaderHeight, useScrollHeader } from '@/shared/ui/scroll-header';
import { Touch } from '@/shared/ui/touch';
import { StickerArt } from '@/shared/ui/sticker-art';
import { addNextTo } from './next-pack';
import { coverOf, canEdit, isOwn, MAX_STICKERS, MIN_STICKERS, type Pack, usePacks } from './store';

const GAP = 9;
const COUNT = 40;
/** Sil düğmesi ve üstündeki boşluk. */
const SECOND = 65;
const reflow = LinearTransition.duration(220).easing(EASE_IN_OUT);

function PackName({ pack }: { pack: Pack }) {
  const t = useStrings();
  const [name, setName] = useState(pack.name);
  const save = () => {
    const next = name.trim();
    if (!next) setName(pack.name);
    else if (next !== pack.name) usePacks.getState().updatePack(pack.id, { name: next });
  };
  return (
    <TextInput
      accessibilityLabel={t.packName} value={name} onChangeText={setName} onEndEditing={save} maxLength={30} returnKeyType="done"
      placeholder={t.packDefault} placeholderTextColor={colors.placeholder} style={[styles.input, continuous]}
    />
  );
}

/** Aşağı kaydırınca sil düğmesi çekilir; yukarı kaydırınca ve sayfa sonunda geri gelir. */
function useTucked(scroll: SharedValue<number>, end: SharedValue<number>) {
  const tucked = useSharedValue(0);
  const from = useSharedValue(0);
  const goal = useSharedValue(false);
  const [hidden, setHidden] = useState(false);
  useAnimatedReaction(() => scroll.get(), (now) => {
    const before = from.get();
    const atEnd = now >= end.get() - 2;
    if (Math.abs(now - before) < 8 && !atEnd) return;
    from.set(now);
    const next = now > before && now > 70 && !atEnd;
    if (next === goal.get()) return;
    goal.set(next);
    tucked.set(withTiming(next ? 1 : 0, MOVE));
    scheduleOnRN(setHidden, next);
  });
  return { tucked, hidden };
}

export function PackScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === id));
  const removeSticker = usePacks((s) => s.removeSticker);
  const { width, height } = useWindowDimensions();
  const cell = (width - gutter * 2 - GAP * 2) / 3;
  const header = useScrollHeader();
  const top = useHeaderHeight();
  const [countAt, setCountAt] = useState<number | null>(null);
  const end = useSharedValue(0);
  const { tucked, hidden } = useTucked(header.scroll, end);
  const actions = useAnimatedStyle(() => ({ transform: [{ translateY: tucked.get() * SECOND }] }));
  const second = useAnimatedStyle(() => ({ opacity: 1 - tucked.get() }));
  const bottom = Math.max(insets.bottom, 16) + 4;
  const back = <IconButton name="back" label={t.back} onPress={() => router.back()} />;
  if (!pack) return <View style={{ flex: 1, backgroundColor: colors.background }}><ScrollHeader scroll={header.scroll} title="" left={back} /></View>;

  const own = isOwn(pack);
  const missing = MIN_STICKERS - pack.stickers.length;
  const stale = changedSinceWhatsApp(pack) > 0;
  const added = addedSinceWhatsApp(pack);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        onScroll={header.onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets onContentSizeChange={(_, content) => end.set(content - height)}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: top + 8, paddingBottom: bottom + SECOND + 56 + 34 }}>
        <View style={styles.head}>
          <View style={{ transform: [{ rotate: '-5deg' }] }}>
            <FoilBag width={104} color={pack.color} title="" cover={coverOf(pack.stickers[0])} />
          </View>
          <View style={{ flex: 1, gap: 7 }}>
            <Text numberOfLines={2} style={text.small}>{own ? t.packName : pack.singles ? t.singlesPackHint : pack.from?.username ? `@${pack.from.username}` : t.discover}</Text>
            {own ? <PackName key={pack.id} pack={pack} /> : <Text numberOfLines={2} style={[text.strong, { fontSize: 20 }]}>{pack.name}</Text>}
          </View>
        </View>
        {/* Sayı satırının yeri; kendisi üstte sabit kalabilsin diye listenin dışında çizilir. */}
        <View onLayout={(event) => setCountAt(event.nativeEvent.layout.y)} style={{ height: COUNT, marginTop: 14, marginBottom: 4 }} />
        <View style={styles.grid}>
          {pack.stickers.map((s) => (
            <Animated.View key={s.id} layout={reflow} exiting={FadeOut.duration(140)} style={[styles.cell, continuous, { width: cell, height: cell }]}>
              <Touch accessibilityLabel={s.emojis.join(' ')} onPress={() => router.push({ pathname: '/sticker', params: { sticker: s.id, packId: id } })} style={{ flex: 1 }}>
                <StickerArt uri={stickerUri(s.file)} framed={s.animated} size={cell - 16} />
              </Touch>
              {canEdit(pack) && (
                <Touch accessibilityLabel={`${t.remove} ${s.emojis.join(' ')}`} feedback={pack.stickers.length === MIN_STICKERS ? 'warning' : 'tap'} onPress={() => removeSticker(id, s.id)} style={styles.remove}>
                  <View style={styles.removeDot}><Icon name="close" size={13} weight={3} /></View>
                </Touch>
              )}
            </Animated.View>
          ))}
          {own && pack.stickers.length < MAX_STICKERS && (
            <Animated.View layout={reflow}>
              <Touch
                accessibilityLabel={t.addSticker} style={[styles.add, continuous, { width: cell, height: cell }]}
                onPress={() => {
                  addNextTo(id);
                  router.navigate('/create');
                }}>
                <Icon name="plus" size={28} />
              </Touch>
            </Animated.View>
          )}
        </View>
        {stale && <Text style={[styles.notice, continuous]}>{added > 0 ? t.whatsAppBehind(added) : t.whatsAppStale}</Text>}
      </Animated.ScrollView>
      <Pinned scroll={header.scroll} at={countAt}>
        <View style={styles.count}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[text.strong, { fontSize: 18 }]}>{t.stickersTitle}</Text>
          <Text maxFontSizeMultiplier={1.3} style={[text.small, { fontVariant: ['tabular-nums'] }]}>{missing > 0 ? t.missing(missing) : `${pack.stickers.length} / ${MAX_STICKERS}`}</Text>
        </View>
      </Pinned>
      <ScrollHeader
        always scroll={header.scroll} title={own ? t.edit : pack.name} left={back}
        right={pack.stickers.length > 0 && !pack.singles
          ? <IconButton name="share" label={t.share} onPress={() => router.push({ pathname: '/share', params: { id } })} />
          : undefined}
      />
      <Animated.View pointerEvents="box-none" style={[styles.actions, actions]}>
        <LinearGradient
          colors={['rgba(15,15,17,0)', 'rgba(15,15,17,0.97)', colors.background]} locations={[0, 0.28, 1]} pointerEvents="box-none"
          style={{ paddingHorizontal: gutter, paddingTop: 34, paddingBottom: bottom, gap: 9 }}>
          {stale ? (
            <Button
              icon="whatsapp" background="#25D366" color="#06240F" label={t.whatsAppAgain} disabled={missing > 0}
              onPress={() => router.push({ pathname: '/send/[target]', params: { target: 'whatsapp', id } })}
            />
          ) : (
            <Button icon="chat" label={t.addToChat} disabled={missing > 0} onPress={() => router.push({ pathname: '/send', params: { id } })} />
          )}
          <Animated.View pointerEvents={hidden ? 'none' : 'auto'} accessibilityElementsHidden={hidden} importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'} style={second}>
            <Button tone="danger" label={t.deletePack} onPress={() => router.push({ pathname: '/pack/delete', params: { id } })} />
          </Animated.View>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  input: { minHeight: 54, borderRadius: 18, backgroundColor: colors.surface, color: colors.text, fontSize: 17, fontWeight: '600', paddingHorizontal: 16 },
  count: { height: COUNT, paddingHorizontal: gutter, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  cell: { borderRadius: 26, backgroundColor: colors.surface, padding: 8 },
  remove: { position: 'absolute', right: -4, top: -6, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  removeDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  add: { borderRadius: 26, borderWidth: 2, borderColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  notice: { marginTop: 18, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 22, overflow: 'hidden', backgroundColor: '#2B2610', color: '#FFE9A3', fontSize: 15, lineHeight: 21, fontWeight: '600' },
});
