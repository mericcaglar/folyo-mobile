import { Image } from 'expo-image';
import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { FOILS, foilFor } from '@/shared/foils';
import { mix } from '@/shared/theme';
import { StickerArt } from './sticker-art';
import { StrokedTitle } from './stroked-title';

/** Yükseklik / genişlik. */
export const BAG_RATIO = 685 / 520;
/** Üst şeridin boyu, yüksekliğe oranı. */
const STRIP = 0.18;
const TEAR_LINE = 0.155;

/** Poşetin önündeki sticker. `moves`: hareketli; çerçeveli durur, oynamaz. */
export type Cover = { uri: string; moves?: boolean };
type Art = { cover?: Cover; children?: ReactNode };
type Labelled = Art & { width: number; color: string; title?: string; subtitle?: string };

/** Poşetin altındaki yumuşak gölge; hazır resimdir, her karede hesaplanmaz. */
function Shade({ width, height }: { width: number; height: number }) {
  const pad = width * 0.15;
  return <Image source={require('@/assets/poset/golge.webp')} contentFit="fill" style={{ position: 'absolute', left: -pad, right: -pad, top: -pad + height * 0.05, height: height + pad * 2 }} />;
}

/** Folyo poşet: her paketin kapağı. Adı yoksa sticker'ı büyür. */
export function FoilBag(props: Labelled) {
  const { width } = props;
  const height = Math.round(width * BAG_RATIO);
  return (
    <View style={{ width, height }}>
      {width > 60 && <Shade width={width} height={height} />}
      <Image source={FOILS[foilFor(props.color)].whole} cachePolicy="memory-disk" contentFit="fill" style={StyleSheet.absoluteFill} />
      <Front {...props} />
    </View>
  );
}

/** Ağzı kopmuş poşet; kopan şerit ayrı çizilir. */
export function TornBody(props: Labelled) {
  const { width } = props;
  const height = Math.round(width * BAG_RATIO);
  return (
    <View style={{ width, height }}>
      <Shade width={width} height={height} />
      <Image source={FOILS[foilFor(props.color)].body} cachePolicy="memory-disk" contentFit="fill" style={StyleSheet.absoluteFill} />
      <Front {...props} />
    </View>
  );
}

export const TornStrip = ({ width, color }: { width: number; color: string }) =>
  <Image source={FOILS[foilFor(color)].strip} contentFit="fill" style={{ width, height: Math.round(width * BAG_RATIO) * STRIP }} />;

/** Poşetin önü: sticker, ad ve alt yazı. */
function Front({ width, color, title = '', subtitle, cover, children }: Labelled) {
  const height = Math.round(width * BAG_RATIO);
  const ink = mix(FOILS[foilFor(color)].color, '#000000', 0.72);
  // Sticker'ın kendi yazısı olabilir; adın iki satırının üstünde biter.
  const art = title ? { left: '19%', top: '13%', width: '62%' } as const : { left: '2%', top: '19%', width: '96%' } as const;
  return (
    <>
      <View style={[styles.art, art]}>
        {cover && <StickerArt uri={cover.uri} framed={cover.moves} still size={width * (title ? 0.62 : 0.96)} />}
        {children}
      </View>
      {title ? (
        <View style={[styles.label, { bottom: height * 0.115 }]}>
          <StrokedTitle width={width * 0.88} size={width * 0.128} stroke={ink}>{title}</StrokedTitle>
          {subtitle && <Text numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.subtitle, { fontSize: Math.max(11, width * 0.085), textShadowColor: ink }]}>{subtitle}</Text>}
        </View>
      ) : null}
    </>
  );
}

/**
 * Yırtılabilen poşet. `tear`: ağzın soldan ne kadarı açıldı (0-1). `fly`: kopan şerit ne kadar uzaklaştı (0-1).
 * Şerit iki pencereyle çizilir: soldaki kopmuş kısım döner, sağdaki yerinde kalır.
 */
export function TearableBag({ width, color, cover, children, tear, fly, shine }: Art & {
  width: number; color: string; tear: SharedValue<number>; fly: SharedValue<number>;
  /** Folyonun üstünden geçen ışık. */
  shine?: ReactNode;
}) {
  const height = Math.round(width * BAG_RATIO);
  const strip = height * STRIP;
  const pivot = height * TEAR_LINE;
  const foil = FOILS[foilFor(color)];
  // Işık yalnız folyonun üstünde görünür; resim gelmeden gri bir kutu olurdu.
  const [foilShown, setFoilShown] = useState(false);

  const loose = useAnimatedStyle(() => {
    const t = tear.get();
    const f = fly.get();
    const px = t * width - width / 2;
    const py = pivot - strip / 2;
    return {
      opacity: t < 0.004 ? 0 : 1 - Math.max(0, (f - 0.55) / 0.45),
      transform: [
        { translateX: px + f * 130 }, { translateY: py - 230 * f + 150 * f * f },
        { rotate: `${t * 24 + f * 120}deg` },
        { translateX: -px }, { translateY: -py },
      ],
    };
  });
  const looseWindow = useAnimatedStyle(() => ({ transform: [{ translateX: (tear.get() - 1) * width }] }));
  const looseArt = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - tear.get()) * width }] }));
  const fixedWindow = useAnimatedStyle(() => ({ transform: [{ translateX: tear.get() * width }] }));
  const fixedArt = useAnimatedStyle(() => ({ transform: [{ translateX: -tear.get() * width }] }));
  const size = { width, height: strip };
  return (
    <View style={{ width, height }}>
      <Shade width={width} height={height} />
      <Image source={foil.body} cachePolicy="memory-disk" onDisplay={() => setFoilShown(true)} contentFit="fill" style={StyleSheet.absoluteFill} />
      <Animated.View style={[styles.window, size, fixedWindow]}>
        <Animated.View style={fixedArt}><Image source={foil.strip} cachePolicy="memory-disk" contentFit="fill" style={size} /></Animated.View>
      </Animated.View>
      {foilShown && shine}
      <View style={[styles.art, { left: '2%', top: '19%', width: '96%' }]}>
        {cover && <StickerArt uri={cover.uri} framed={cover.moves} still first size={width * 0.96} />}
        {children}
      </View>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, size, loose]}>
        <Animated.View style={[styles.window, size, looseWindow]}>
          <Animated.View style={looseArt}><Image source={foil.strip} cachePolicy="memory-disk" contentFit="fill" style={size} /></Animated.View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { position: 'absolute', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  window: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  label: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  subtitle: { color: '#FFFFFF', fontWeight: '700', textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 }, marginTop: 1 },
});
