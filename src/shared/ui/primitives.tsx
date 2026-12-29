import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { MOVE } from '@/shared/motion';
import { colors, continuous, fonts, hologram } from '@/shared/theme';
import { Icon, type IconName } from './icon';
import { FoilFill } from './living';
import { Touch } from './touch';

export function Title({ size = 30, style, ...rest }: TextProps & { size?: number }) {
  return (
    <Text
      accessibilityRole="header"
      maxFontSizeMultiplier={1.2}
      {...rest}
      style={[
        { fontFamily: fonts.heading, fontSize: size, lineHeight: size * 1.16, letterSpacing: size * -0.045, color: colors.text },
        style,
      ]}
    />
  );
}

export function Body({ style, ...rest }: TextProps) {
  return <Text maxFontSizeMultiplier={1.4} {...rest} style={[styles.body, style]} />;
}

type ButtonTone = 'primary' | 'foil' | 'secondary' | 'danger' | 'plain';
const TONES: Record<ButtonTone, { background: string; text: string }> = {
  primary: { background: colors.text, text: colors.background },
  /** Yalnız folyo+'ya giden düğme. */
  foil: { background: hologram[0], text: colors.background },
  secondary: { background: colors.surface2, text: colors.text },
  danger: { background: colors.dangerSurface, text: colors.dangerText },
  plain: { background: 'transparent', text: colors.text },
};

export function Button({
  label, onPress, tone = 'primary', icon, disabled, style, background = TONES[tone].background, color: text = TONES[tone].text,
}: {
  label: string; onPress: () => void; tone?: ButtonTone; icon?: IconName; disabled?: boolean; style?: StyleProp<ViewStyle>;
  /** Başka uygulamanın rengiyle çizmek için. */
  background?: string; color?: string;
}) {
  return (
    <Touch
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={[
        styles.button, continuous,
        { backgroundColor: background, minHeight: tone === 'plain' ? 44 : 56, opacity: disabled ? 0.4 : 1 },
        tone === 'foil' && { overflow: 'hidden' },
        style,
      ]}>
      {tone === 'foil' && <FoilFill duration={6000} />}
      {icon && <Icon name={icon} size={21} color={text} />}
      <Text numberOfLines={2} maxFontSizeMultiplier={1.3} style={[styles.buttonText, { color: text }]}>{label}</Text>
    </Touch>
  );
}

export function IconButton({
  name, label, onPress, disabled, background = colors.surface2, color, filled,
}: { name: IconName; label: string; onPress: () => void; disabled?: boolean; background?: string; color?: string; filled?: boolean }) {
  return (
    <Touch
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.iconButton, { backgroundColor: background, opacity: disabled ? 0.35 : 1 }]}>
      <Icon name={name} color={color} filled={filled} />
    </Touch>
  );
}

export function TopBar({ left, title, middle, right }: { left?: ReactNode; title?: string; /** Başlığın yerine düğme koymak için. */ middle?: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.topBar}>
      <View style={styles.topSide}>{left}</View>
      {middle ? <View style={{ flexDirection: 'row', gap: 8 }}>{middle}</View> : <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.topTitle}>{title}</Text>}
      <View style={[styles.topSide, { justifyContent: 'flex-end' }]}>{right}</View>
    </View>
  );
}

export function Segments({
  options, value, onChange,
}: { options: readonly string[]; value: number; onChange: (index: number) => void }) {
  const [width, setWidth] = useState(0);
  const step = (width - 6 - (options.length - 1) * 2) / options.length;
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: withTiming(value * (step + 2), MOVE) }] }));
  return (
    <View style={[styles.segments, continuous]} accessibilityRole="tablist" onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && <Animated.View pointerEvents="none" style={[styles.pill, continuous, { width: step }, pill]} />}
      {options.map((option, i) => (
        <Touch
          key={option}
          feedback="select"
          accessibilityRole="tab"
          accessibilityState={{ selected: i === value }}
          onPress={() => onChange(i)}
          style={[styles.segment, continuous]}>
          <Text numberOfLines={1} style={[styles.segmentText, { color: i === value ? colors.text : colors.textSecondary }]}>
            {option}
          </Text>
        </Touch>
      ))}
    </View>
  );
}

export const text = {
  strong: { color: colors.text, fontSize: 16, fontWeight: '700' } satisfies TextStyle,
  small: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 } satisfies TextStyle,
};

const styles = StyleSheet.create({
  body: { color: colors.textSecondary, fontSize: 16, lineHeight: 22 },
  button: {
    borderRadius: 28, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
  },
  buttonText: { fontSize: 17, fontWeight: '700', letterSpacing: -0.17, textAlign: 'center', flexShrink: 1 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  topBar: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  topSide: { flex: 1, minWidth: 44, flexDirection: 'row', gap: 8 },
  topTitle: { flexShrink: 1, color: colors.text, fontSize: 17, fontWeight: '700', letterSpacing: -0.17 },
  segments: { flexDirection: 'row', gap: 2, padding: 3, borderRadius: 15, backgroundColor: colors.surface },
  pill: { position: 'absolute', left: 3, top: 3, bottom: 3, borderRadius: 12, backgroundColor: colors.surface3 },
  segment: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  segmentText: { fontSize: 15, fontWeight: '600' },
});
