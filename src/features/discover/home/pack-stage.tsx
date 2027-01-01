import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused } from 'expo-router';
import { type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, FadeOut, type SharedValue, useAnimatedReaction, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { compact } from '@/shared/format';
import { haptic } from '@/shared/haptics';
import { useLanguage, useStrings } from '@/shared/i18n';
import { EASE_IN_OUT, EASE_OUT } from '@/shared/motion';
import { colors } from '@/shared/theme';
import { Button, IconButton } from '@/shared/ui/primitives';
import { useTilt } from '@/shared/ui/tilt';
import { Touch } from '@/shared/ui/touch';
import { useLoop } from '@/shared/use-loop';
import { type PackCard, preparePack, usePublicPack } from '../api';
import { useAddToChat } from '../use-add-to-chat';
import { landed, restingAt, wrap } from './stage-math';
import { BAG, SPILL, Spilled, STAGE, StageBag, StageGlow, type StageState, StageTitle } from './stage-parts';
import { TearBar } from './tear-bar';

const AUTO_EVERY = 4600;
/** Kendiliğinden bu kadar paket döner, sonra durur. */
const AUTO_TURNS = 3;

export type StageHandle = { /** Sıradaki pakete geçer; açık paket yerinde kalır. */ next: () => void };

/** Keşfet'in sahnesi: paketler arasında gezilir, ağzı yırtılınca sticker'lar dışarı dökülür. */
export function PackStage({ packs, dailyId, scroll, ref }: { packs: PackCard[]; dailyId?: string; /** Sayfanın kaydırması; sahne yukarıda kalınca durur. */ scroll: SharedValue<number>; ref?: Ref<StageHandle> }) {
  const t = useStrings();
  const language = useLanguage();
  const inset = useSafeAreaInsets().top;
  const still = useReducedMotion();
  const focused = useIsFocused();
  const count = packs.length;
  const [away, setAway] = useState(false);
  useAnimatedReaction(() => scroll.get() > STAGE + inset, (now, before) => {
    if (now !== (before ?? false)) scheduleOnRN(setAway, now);
  });
  const [turn, setTurn] = useState(0);
  const [opened, setOpened] = useState(false);
  const touched = useRef(false);
  const auto = useRef(0);
  const index = ((turn % count) + count) % count;
  const pack = packs[index];
  const { data: detail } = usePublicPack(pack.id);
  const { busy, add } = useAddToChat();
  // Sıradaki paketin sticker'ları önceden iner; döndüğünde yerinde olurlar.
  const upcoming = packs[(index + 1) % count].id;
  useEffect(() => {
    if (focused) preparePack(upcoming, SPILL + 1);
  }, [focused, upcoming]);

  const { x, y, sensor } = useTilt(BAG.width, BAG.height, away);
  const pos = useSharedValue(0);
  const start = useSharedValue(0);
  const tear = useSharedValue(0);
  const fly = useSharedValue(0);
  const open = useSharedValue(0);
  const bob = useLoop({ duration: 2400, reverse: true, from: 0.5, paused: away });
  const state: StageState = { x, y, pos, tear, fly, open, bob };

  // İlk dokunuşa kadar topuz arada bir sağa kıpırdar.
  const nudge = useSharedValue(0);
  useEffect(() => {
    if (still || !focused || away || touched.current) return;
    const half = { duration: 750, easing: Easing.inOut(Easing.sin) };
    nudge.set(withDelay(1200, withRepeat(withSequence(withTiming(7, half), withTiming(0, half), withDelay(1500, withTiming(0, { duration: 0 }))), -1)));
    return () => nudge.set(0);
  }, [still, focused, away, nudge]);

  function advance() {
    const next = Math.round(pos.get()) + 1;
    pos.set(withTiming(next, { duration: still ? 0 : 620, easing: EASE_IN_OUT }));
    setTurn(next);
  }
  useImperativeHandle(ref, () => ({ next: () => {
    if (!opened && count > 1) advance();
  } }));
  function go(next: number) {
    if (next !== turn) haptic.select();
    setTurn(next);
  }
  useEffect(() => {
    if (!focused || still || away || opened || count < 2) return;
    const timer = setInterval(() => {
      if (touched.current || auto.current >= AUTO_TURNS) return clearInterval(timer);
      auto.current++;
      const next = Math.round(pos.get()) + 1;
      pos.set(withTiming(next, { duration: 620, easing: EASE_IN_OUT }));
      setTurn(next);
    }, AUTO_EVERY);
    return () => clearInterval(timer);
  }, [focused, still, away, opened, count, pos]);
  const touch = () => {
    touched.current = true;
    nudge.set(withTiming(0, { duration: 160, easing: EASE_OUT }));
  };

  function spill() {
    haptic.heavy();
    tear.set(1);
    setOpened(true);
    fly.set(withTiming(1, { duration: still ? 0 : 520, easing: Easing.out(Easing.quad) }));
    open.set(withDelay(still ? 0 : 120, withTiming(1, { duration: still ? 0 : 820, easing: Easing.linear })));
  }
  function close() {
    haptic.tap();
    open.set(withTiming(0, { duration: still ? 0 : 420, easing: EASE_OUT }));
    fly.set(withTiming(0, { duration: still ? 0 : 420, easing: EASE_OUT }));
    tear.set(withTiming(0, { duration: still ? 0 : 420, easing: EASE_OUT }));
    setOpened(false);
  }
  /** Poşete dokununca ağzı kendi yırtılır. */
  function rip() {
    if (tear.get() > 0) return;
    tear.set(withTiming(1, { duration: still ? 0 : 460, easing: EASE_IN_OUT }, (finished) => {
      if (finished) scheduleOnRN(spill);
    }));
  }
  function tap(at: number, width: number) {
    touch();
    if (opened) return close();
    const side = count < 2 ? 0 : at < width * 0.2 ? -1 : at > width * 0.8 ? 1 : 0;
    if (!side) return rip();
    pos.set(withTiming(turn + side, { duration: 360, easing: EASE_OUT }));
    go(turn + side);
  }

  const [width, setWidth] = useState(0);
  const pan = usePanGesture({
    enabled: !opened && count > 1,
    activeOffsetX: [-6, 6],
    failOffsetY: [-12, 12],
    onActivate: () => {
      'worklet';
      start.set(Math.round(pos.get()));
      scheduleOnRN(touch);
    },
    onUpdate: (event) => {
      'worklet';
      const moved = -event.translationX / BAG.width;
      pos.set(start.get() + Math.max(-1.2, Math.min(1.2, moved)));
    },
    onDeactivate: (event) => {
      'worklet';
      const next = restingAt(start.get(), pos.get(), event.velocityX);
      pos.set(withTiming(next, { duration: 380, easing: EASE_OUT }));
      scheduleOnRN(go, next);
    },
  });
  const press = useTapGesture({
    onDeactivate: (event) => {
      'worklet';
      if (!event.canceled) scheduleOnRN(tap, event.x, width);
    },
  });
  const gesture = useExclusiveGestures(pan, press);

  const near = (i: number, reach: number) => Math.abs(wrap(i - turn, count)) <= reach;
  const inner = detail?.stickers.slice(1, SPILL + 1) ?? [];
  // Az sticker'lı pakette kapaktaki de dışarı çıkar.
  const stickers = inner.length < 3 ? detail?.stickers.slice(0, SPILL) ?? [] : inner;
  const spilled = stickers.length;
  useAnimatedReaction(() => landed(open.get(), spilled, SPILL), (now, before) => {
    if (before !== null && now > before) scheduleOnRN(haptic.tap);
  });
  const note = pack.id === dailyId ? t.packOfDay : pack.takeCount ? t.gotIt(compact(pack.takeCount, language)) : t.stickers(pack.stickerCount);

  return (
    <View style={{ height: STAGE + inset }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {sensor}
      <View pointerEvents="none" style={styles.light}>
        {packs.map((item, i) => near(i, 1.5) && <StageGlow key={item.id} pack={item} index={i} count={count} state={state} />)}
        <LinearGradient colors={['rgba(15,15,17,0)', colors.background]} style={styles.fade} />
      </View>
      {packs.map((item, i) => near(i, 1.5) && <StageTitle key={item.id} pack={item} index={i} count={count} state={state} top={inset + 56} />)}
      <GestureDetector gesture={gesture}>
        <View
          accessible={!opened} accessibilityRole="adjustable" accessibilityLabel={`${pack.title}, ${note}`}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]}
          onAccessibilityAction={({ nativeEvent: { actionName } }) => tap(actionName === 'increment' ? width : actionName === 'decrement' ? 0 : width / 2, width)}
          style={[styles.touch, { top: inset + 56 }]}>
          {packs.map((item, i) => near(i, 2) && <StageBag key={item.id} pack={item} index={i} count={count} state={state} top={BAG.top - 56} active={i === index} />)}
        </View>
      </GestureDetector>
      {stickers.map((sticker, order) => (
        <Spilled
          key={sticker.id} sticker={sticker} order={order} index={index} count={count} state={state} top={inset} opened={opened}
          onPress={() => router.push({ pathname: '/sticker', params: { sticker: sticker.id, remote: pack.id } })}
        />
      ))}
      <View pointerEvents="box-none" style={styles.actions}>
        {!opened && (
          <Animated.View key={pack.id} entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)}>
            <Touch accessibilityRole="link" onPress={() => router.push({ pathname: '/p/[id]', params: { id: pack.id } })} style={styles.owner}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.ownerText}>
                {pack.owner.username && `@${pack.owner.username} · `}<Text style={{ color: colors.textSoft }}>{note}</Text>
              </Text>
            </Touch>
          </Animated.View>
        )}
        {opened ? (
          <Animated.View entering={FadeIn.duration(220).delay(180)} style={styles.opened}>
            <IconButton name="close" label={t.close} onPress={close} />
            <Button label={busy ? t.downloading : t.addAllToChat} disabled={busy || !detail} onPress={() => add(detail)} style={{ flex: 1 }} />
          </Animated.View>
        ) : <TearBar tear={tear} nudge={nudge} onTorn={spill} onTouch={touch} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  light: { position: 'absolute', left: 0, right: 0, top: -160, bottom: 0 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 250 },
  touch: { position: 'absolute', left: 0, right: 0, height: STAGE - 56 - 130, zIndex: 2 },
  actions: { position: 'absolute', left: 0, right: 0, bottom: 28, zIndex: 14, alignItems: 'center' },
  owner: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, marginBottom: -4 },
  ownerText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  opened: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 24 },
});
