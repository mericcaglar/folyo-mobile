import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, FadeOut, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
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
import { type PackCard, usePublicPack } from '../api';
import { useAddToChat } from '../use-add-to-chat';
import { restingAt, wrap } from './stage-math';
import { BAG, SPILL, Spilled, STAGE, StageBag, StageGlow, type StageState, StageTitle } from './stage-parts';
import { TearBar } from './tear-bar';

const AUTO_EVERY = 4600;
/** Kendiliğinden bu kadar paket döner, sonra durur. */
const AUTO_TURNS = 3;

/** Keşfet'in sahnesi: paketler arasında gezilir, ağzı yırtılınca sticker'lar dışarı dökülür. */
export function PackStage({ packs, dailyId }: { packs: PackCard[]; dailyId?: string }) {
  const t = useStrings();
  const language = useLanguage();
  const inset = useSafeAreaInsets().top;
  const still = useReducedMotion();
  const focused = useIsFocused();
  const count = packs.length;
  const [turn, setTurn] = useState(0);
  const [opened, setOpened] = useState(false);
  const touched = useRef(false);
  const auto = useRef(0);
  const index = ((turn % count) + count) % count;
  const pack = packs[index];
  const { data: detail } = usePublicPack(pack.id);
  const { busy, add } = useAddToChat();

  const { x, y, sensor } = useTilt(BAG.width, BAG.height);
  const pos = useSharedValue(0);
  const start = useSharedValue(0);
  const tear = useSharedValue(0);
  const fly = useSharedValue(0);
  const open = useSharedValue(0);
  const bob = useSharedValue(0.5);
  const state: StageState = { x, y, pos, tear, fly, open, bob };

  useEffect(() => {
    if (!still) bob.set(withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [still, bob]);

  function go(next: number) {
    if (next !== turn) haptic.select();
    setTurn(next);
  }
  useEffect(() => {
    if (!focused || still || opened || count < 2) return;
    const timer = setInterval(() => {
      if (touched.current || auto.current >= AUTO_TURNS) return clearInterval(timer);
      auto.current++;
      const next = Math.round(pos.get()) + 1;
      pos.set(withTiming(next, { duration: 620, easing: EASE_IN_OUT }));
      setTurn(next);
    }, AUTO_EVERY);
    return () => clearInterval(timer);
  }, [focused, still, opened, count, pos]);
  const touch = () => {
    touched.current = true;
  };

  function spill() {
    haptic.success();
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
        ) : <TearBar tear={tear} onTorn={spill} onTouch={touch} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  light: { position: 'absolute', left: 0, right: 0, top: -160, bottom: 0 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 250 },
  touch: { position: 'absolute', left: 0, right: 0, height: STAGE - 56 - 130 },
  actions: { position: 'absolute', left: 0, right: 0, bottom: 28, zIndex: 14, alignItems: 'center' },
  owner: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, marginBottom: -4 },
  ownerText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  opened: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 24 },
});
