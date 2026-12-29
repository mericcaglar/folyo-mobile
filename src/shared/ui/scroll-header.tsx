import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, type SharedValue, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, gutter } from '@/shared/theme';
import { Frost } from './frost';

const BAR = 54;
/** Bu kadar kayınca çubuk tam yerindedir. */
const TRAVEL = 60;

export function useScrollHeader() {
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scroll.set(event.contentOffset.y));
  return { scroll, onScroll };
}

/** Çubuğun boyu; altından kayan liste içeriğine üstten bu kadar pay verilir. */
export const useHeaderHeight = () => useSafeAreaInsets().top + 6 + BAR;

/**
 * Üstte sabit duran çubuk: kaydırınca zemini buzlanır, sayfadaki büyük başlığın yerine adı ortaya gelir.
 * İçeriğin üstünde durur; listeden SONRA çizilmeli.
 */
export function ScrollHeader({ scroll, title, icon, left, right, always = false, inline = false, travel = TRAVEL }: {
  scroll: SharedValue<number>; title: string; left?: ReactNode; right?: ReactNode;
  /** Adın yanındaki küçük resim: avatar ya da poşet. */
  icon?: ReactNode;
  /** Başlık baştan görünür; sayfada büyük başlık yoksa. */
  always?: boolean;
  /** Yer kaplar, içerik altından geçmez. Listenin kendi yapışkan başlığı varsa gerekir. */
  inline?: boolean;
  /** Sayfadaki büyük baş daha uzunsa adın geleceği yer. */
  travel?: number;
}) {
  const { top } = useSafeAreaInsets();
  const ground = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [0, TRAVEL], [0, 1], 'clamp') }));
  const name = useAnimatedStyle(() => {
    const shown = always ? 1 : interpolate(scroll.get(), [travel * 0.62, travel], [0, 1], 'clamp');
    return { opacity: shown, transform: [{ translateY: (1 - shown) * 10 }] };
  });
  return (
    <View pointerEvents="box-none" style={[{ paddingTop: top + 6, zIndex: 3 }, !inline && styles.over]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, ground]}><Frost /></Animated.View>
      <View pointerEvents="box-none" style={styles.bar}>
        <View style={styles.side}>{left}</View>
        <Animated.View pointerEvents="none" accessibilityElementsHidden={!always} importantForAccessibility={always ? 'auto' : 'no-hide-descendants'} style={[styles.name, name]}>
          {icon}
          <Animated.Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.title}>{title}</Animated.Text>
        </Animated.View>
        <View style={[styles.side, { justifyContent: 'flex-end' }]}>{right}</View>
      </View>
    </View>
  );
}

/** Sayfadaki büyük başlık: kaydıkça küçülüp söner, yerini çubuktaki ada bırakır. */
export function Shrinking({ scroll, from = '50%', children }: { scroll: SharedValue<number>; /** Küçülürken sabit kalan kenar. */ from?: '0%' | '50%'; children: ReactNode }) {
  const still = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const k = interpolate(scroll.get(), [0, TRAVEL], [0, 1], 'clamp');
    return { opacity: Math.max(0, 1 - k * 1.25), transform: still ? [] : [{ translateY: k * 18 }, { scale: 1 - k * 0.22 }] };
  });
  return <Animated.View style={[{ transformOrigin: `${from} 100%` }, style]}>{children}</Animated.View>;
}

/** Poşet ya da kart gibi büyük baş: kaydıkça geride kalır, küçülür ve söner. */
export function FadingHead({ scroll, travel, children }: { scroll: SharedValue<number>; travel: number; children: ReactNode }) {
  const still = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const k = interpolate(scroll.get(), [0, travel], [0, 1], 'clamp');
    return { opacity: Math.max(0, 1 - k * 1.15), transform: still ? [] : [{ translateY: k * 80 }, { scale: 1 - k * 0.24 }] };
  });
  return <Animated.View style={[{ transformOrigin: '50% 70%' }, style]}>{children}</Animated.View>;
}

/**
 * Listeyle kayan, çubuğun altına gelince orada kalan parça. `at`: listedeki yeri (içerik başından).
 * Listede aynı boyda boş yer bırakılır.
 */
export function Pinned({ scroll, at, children }: { scroll: SharedValue<number>; at: number | null; children: ReactNode }) {
  const header = useHeaderHeight();
  const place = useAnimatedStyle(() => ({ opacity: at === null ? 0 : 1, transform: [{ translateY: Math.max(header, (at ?? 0) - scroll.get()) }] }));
  const ground = useAnimatedStyle(() => ({ opacity: at === null ? 0 : interpolate(scroll.get(), [at - header - 24, at - header], [0, 1], 'clamp') }));
  return (
    <Animated.View pointerEvents={at === null ? 'none' : 'box-none'} style={[styles.over, { zIndex: 2 }, place]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, ground]}><Frost /></Animated.View>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  over: { position: 'absolute', left: 0, right: 0, top: 0 },
  bar: { height: BAR, paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', gap: 10 },
  side: { minWidth: 46, flexDirection: 'row', gap: 8 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  title: { flexShrink: 1, color: colors.text, fontSize: 17, fontWeight: '700' },
});
