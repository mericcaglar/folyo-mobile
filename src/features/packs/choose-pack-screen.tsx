import { router } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { releaseResult, useDraft } from '@/features/draft/store';
import { stickerUri } from '@/shared/files';
import { FOILS, foilFor } from '@/shared/foils';
import { useStrings } from '@/shared/i18n';
import { EASE_OUT } from '@/shared/motion';
import { colors, continuous, fonts, gutter } from '@/shared/theme';
import { BAG_RATIO, TearableBag, type Cover } from '@/shared/ui/foil-bag';
import { Glow } from '@/shared/ui/glow';
import { Icon } from '@/shared/ui/icon';
import { Floating } from '@/shared/ui/living';
import { Button, IconButton, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { StickerArt } from '@/shared/ui/sticker-art';
import { Touch } from '@/shared/ui/touch';
import { toastAdded } from './added-toast';
import { usePackLimits } from './limits';
import { nextPack } from './next-pack';
import { saveStickers } from './save-sticker';
import { coverOf, isOwn, MAX_STICKERS, MIN_STICKERS, newSticker, type Pack, usePacks } from './store';

const NEW = 'new';
const SINGLE = 'single';
const NEW_COLOR = FOILS.mavi.color;
const BAG = 130;
/** Poşetler bu aralıkla üst üste biner. */
const STEP = 81;
const FAN = [-7, -3, 3, 7] as const;

/** Yelpazedeki poşet. Seçilince öne çıkar, ağzı aralanır. */
function FanBag({ order, chosen, full, color, cover, label, onPress, children }: {
  order: number; chosen: boolean; full?: boolean; color: string; cover?: Cover; label: string; onPress: () => void; children?: ReactNode;
}) {
  const still = useReducedMotion();
  const on = useSharedValue(chosen ? 1 : 0);
  const fly = useSharedValue(0);
  const ajar = useSharedValue(0);
  useEffect(() => {
    const move = { duration: still ? 0 : 260, easing: EASE_OUT };
    on.set(withTiming(chosen ? 1 : 0, move));
    ajar.set(withTiming(chosen ? 0.36 : 0, move));
  }, [chosen, still, on, ajar]);
  const style = useAnimatedStyle(() => {
    const k = on.get();
    return { opacity: (full ? 0.35 : 0.62) + k * (full ? 0.65 : 0.38), transform: [{ translateY: k * -26 }, { rotate: `${FAN[order % FAN.length] * (1 - k)}deg` }, { scale: 1 + k * 0.18 }] };
  });
  return (
    <Animated.View style={[{ width: BAG, marginRight: STEP - BAG, zIndex: chosen ? 9 : order, transformOrigin: '50% 100%' }, style]}>
      <Touch feedback="select" disabled={full} accessibilityRole="radio" accessibilityState={{ checked: chosen, disabled: full }} accessibilityLabel={label} onPress={onPress}>
        <TearableBag width={BAG} color={color} cover={cover} tear={ajar} fly={fly}>{children}</TearableBag>
      </Touch>
    </Animated.View>
  );
}

export function ChoosePackScreen() {
  const t = useStrings();
  const { width, height } = useWindowDimensions();
  const allPacks = usePacks((s) => s.packs);
  // Keşfet'ten alınan paket başkasınındır; içine sticker konmaz, sınırdan yemez.
  const packs = allPacks.filter(isOwn);
  const result = useDraft((s) => s.result);
  const kind = useDraft((s) => s.resultKind);
  // Başkasının sticker'ı kendi adına paylaşılamaz.
  const taken = Boolean(kind.origin);
  const { takenPerPack, full: limited } = usePackLimits();
  const limit = taken ? takenPerPack : MAX_STICKERS;
  const available = packs.find((p) => p.stickers.length < limit);
  const [choice, setChoice] = useState(() => {
    const wanted = packs.find((p) => p.id === nextPack());
    return (wanted && wanted.stickers.length < limit ? wanted : available)?.id ?? NEW;
  });
  const [name, setName] = useState('');
  const chosen = packs.find((p) => p.id === choice);
  const color = chosen?.color ?? NEW_COLOR;

  const next = (to: string) => {
    const { resultKind, color: draftColor } = useDraft.getState();
    const { emojis, ...rest } = resultKind;
    // Keşfet'ten alınanın emojisi bellidir; kişi baktığı yere döner.
    if (result && emojis && to !== SINGLE && !(to === NEW && limited)) {
      const id = saveStickers([{ ...newSticker(result, emojis), ...rest }], to === NEW ? { name: name.trim() || t.packDefault, color: draftColor } : { packId: to });
      releaseResult();
      router.back();
      return toastAdded(id, t);
    }
    if (to === SINGLE) router.push({ pathname: '/pack/emoji', params: { single: '1' } });
    else if (to !== NEW) router.push({ pathname: '/pack/emoji', params: { packId: to } });
    else if (limited) router.push('/pack/limit');
    else router.push({ pathname: '/pack/emoji', params: { name: name.trim() || t.packDefault } });
  };

  const describe = (pack: Pack) => {
    const count = pack.stickers.length;
    if (count >= limit) return t.packFull(limit);
    return count + 1 === MIN_STICKERS ? t.readyWithThis(count) : t.stickers(count);
  };
  const fan = BAG + packs.length * STEP;

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Screen>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}><Glow color={FOILS[foilFor(color)].color} opacity={0.5} y="28%" /></View>
        <TopBar left={<IconButton name="back" label={t.back} background="rgba(20,20,22,0.55)" onPress={() => router.back()} />} title={t.addToPack} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={styles.content}>
          {result && <Floating style={{ transform: [{ rotate: '-5deg' }] }}><StickerArt uri={stickerUri(result)} framed={kind.animated} size={Math.min(224, height * 0.27)} /></Floating>}
          <ScrollView
            horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" keyboardShouldPersistTaps="handled"
            style={{ alignSelf: 'stretch', flexGrow: 0 }} contentContainerStyle={[styles.fan, { minWidth: width, paddingLeft: Math.max(gutter + 8, (width - fan) / 2), paddingRight: BAG - STEP + Math.max(gutter + 8, (width - fan) / 2) }]}>
            {packs.map((pack, i) => (
              <FanBag
                key={pack.id} order={i} chosen={choice === pack.id} full={pack.stickers.length >= limit} color={pack.color} cover={coverOf(pack.stickers[0])}
                label={`${pack.name}, ${describe(pack)}`} onPress={() => setChoice(pack.id)}
              />
            ))}
            <FanBag order={packs.length} chosen={choice === NEW} color={NEW_COLOR} label={`${t.newPack}, ${t.newPackHint}`} onPress={() => setChoice(NEW)}><Icon name="plus" size={56} weight={3} color="#FFFFFF" /></FanBag>
          </ScrollView>
          {choice === NEW && !limited ? (
            <TextInput
              accessibilityLabel={t.packName} value={name} onChangeText={setName} maxLength={30} returnKeyType="done" textAlign="center"
              placeholder={t.packDefault} placeholderTextColor={colors.placeholder} style={[styles.input, continuous]}
            />
          ) : <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={styles.name}>{chosen?.name ?? t.newPack}</Text>}
          <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={styles.detail}>{chosen ? describe(chosen) : t.newPackHint}</Text>
        </ScrollView>
        <Button label={t.addToPack} disabled={!result} onPress={() => next(choice)} />
        {!taken && <Button tone="plain" label={t.shareSingle} disabled={!result} onPress={() => next(SINGLE)} style={{ marginBottom: -10 }} />}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  fan: { paddingTop: 62, paddingBottom: 22, height: Math.round(BAG * BAG_RATIO) + 84 },
  name: { fontFamily: fonts.display, color: colors.text, fontSize: 25, lineHeight: 32, letterSpacing: -1.6, paddingHorizontal: gutter },
  detail: { color: colors.textSoft, fontSize: 16, marginTop: 4, marginBottom: 12 },
  input: { alignSelf: 'stretch', marginHorizontal: gutter + 20, minHeight: 54, borderRadius: 27, backgroundColor: 'rgba(37,37,41,0.92)', color: colors.text, fontSize: 18, fontWeight: '700', paddingHorizontal: 18 },
});
