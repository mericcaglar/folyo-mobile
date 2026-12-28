import { Image, type ImageSource } from 'expo-image';
import { type ReactNode, useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { fonts, mix } from '@/shared/theme';

/** Yükseklik / genişlik. */
export const BAG_RATIO = 1.266;

function outline(width: number, height: number) {
  const teeth = 20;
  const step = width / (teeth * 2);
  const depth = height * 0.015;
  const top = Array.from({ length: teeth * 2 + 1 }, (_, i) => `${i * step} ${i % 2 ? 0 : depth}`);
  const bottom = Array.from({ length: teeth * 2 + 1 }, (_, i) => `${width - i * step} ${i % 2 ? height : height - depth}`);
  return `M${[...top, ...bottom].join('L')}Z`;
}

/** Folyo poşet: her paketin kapağı. */
export function FoilBag({
  width, color, title, subtitle, image, children,
}: {
  width: number; color: string; title: string; subtitle?: string;
  image?: ImageSource | number; children?: ReactNode;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const height = Math.round(width * BAG_RATIO);
  const k = width / 158;
  const crimp = 17 * k;
  const dark = mix(color, '#000000', 0.42);
  const light = mix(color, '#FFFFFF', 0.42);
  const soft = mix(color, '#FFFFFF', 0.2);
  const stops: [number, string][] = [
    [0, dark], [0.09, color], [0.17, light], [0.27, color], [0.58, color], [0.74, soft], [0.84, color], [0.92, light], [1, dark],
  ];
  const lines = Array.from({ length: Math.floor(width / 4) }, (_, i) => `M${i * 4 + 1} 0V${crimp}M${i * 4 + 1} ${height - crimp}V${height}`).join('');
  return (
    <View style={{ width, height, filter: [{ dropShadow: { offsetX: 0, offsetY: 10, standardDeviation: 9, color: 'rgba(0,0,0,0.45)' } }] }}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0.1">
            {stops.map(([offset, c]) => <Stop key={offset} offset={offset} stopColor={c} />)}
          </LinearGradient>
          <RadialGradient id={`${id}l`} cx="30%" cy="0%" rx="100%" ry="46%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.38" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`${id}d`} cx="80%" cy="100%" rx="90%" ry="40%">
            <Stop offset="0" stopColor="#000000" stopOpacity="0.34" />
            <Stop offset="1" stopColor="#000000" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Path d={outline(width, height)} fill={`url(#${id}m)`} />
        <Rect y={crimp} width={width} height={height - crimp * 2} fill={`url(#${id}l)`} />
        <Rect y={crimp} width={width} height={height - crimp * 2} fill={`url(#${id}d)`} />
        <Path d={lines} stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={1.5} />
        <Path d={`M0 ${crimp}H${width}M0 ${height - crimp}H${width}`} stroke="#000000" strokeOpacity={0.25} />
      </Svg>
      <View style={{ position: 'absolute', left: 20 * k, top: 18 * k, width: 117 * k, height: 117 * k }}>
        {image != null && <Image source={image} contentFit="contain" transition={120} style={StyleSheet.absoluteFill} />}
        {children}
      </View>
      <View style={{ position: 'absolute', left: 10 * k, right: 10 * k, bottom: 24 * k, alignItems: 'center' }}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1} style={[styles.title, { fontSize: 18 * k, lineHeight: 22 * k, letterSpacing: -0.9 * k }]}>
          {title}
        </Text>
        {subtitle && <Text numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.subtitle, { fontSize: 13 * k }]}>{subtitle}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.heading, color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  subtitle: { color: '#FFFFFF', fontWeight: '600', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
});
