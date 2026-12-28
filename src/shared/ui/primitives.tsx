import { type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';

import { colors, continuous, fonts } from '@/shared/theme';
import { Icon, type IconName } from './icon';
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

type ButtonTone = 'primary' | 'secondary' | 'danger' | 'plain';
const TONES: Record<ButtonTone, { background: string; text: string }> = {
  primary: { background: colors.text, text: colors.background },
  secondary: { background: colors.surface2, text: colors.text },
  danger: { background: colors.dangerSurface, text: colors.dangerText },
  plain: { background: 'transparent', text: colors.text },
};

export function Button({
  label, onPress, tone = 'primary', icon, disabled, style,
}: {
  label: string; onPress: () => void; tone?: ButtonTone; icon?: IconName; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { background, text } = TONES[tone];
  return (
    <Touch
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={[
        styles.button, continuous,
        { backgroundColor: background, minHeight: tone === 'plain' ? 44 : 56, opacity: disabled ? 0.4 : 1 },
        style,
      ]}>
      {icon && <Icon name={icon} size={21} color={text} />}
      <Text maxFontSizeMultiplier={1.3} style={[styles.buttonText, { color: text }]}>{label}</Text>
    </Touch>
  );
}

export function IconButton({
  name, label, onPress, disabled, background = colors.surface2,
}: { name: IconName; label: string; onPress: () => void; disabled?: boolean; background?: string }) {
  return (
    <Touch
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.iconButton, { backgroundColor: background, opacity: disabled ? 0.35 : 1 }]}>
      <Icon name={name} />
    </Touch>
  );
}

export function TopBar({ left, title, right }: { left?: ReactNode; title?: string; right?: ReactNode }) {
  return (
    <View style={styles.topBar}>
      <View style={styles.topSide}>{left}</View>
      <Text numberOfLines={1} style={styles.topTitle}>{title}</Text>
      <View style={[styles.topSide, { justifyContent: 'flex-end' }]}>{right}</View>
    </View>
  );
}

export function Segments({
  options, value, onChange,
}: { options: readonly string[]; value: number; onChange: (index: number) => void }) {
  return (
    <View style={[styles.segments, continuous]} accessibilityRole="tablist">
      {options.map((option, i) => (
        <Touch
          key={option}
          feedback="select"
          accessibilityRole="tab"
          accessibilityState={{ selected: i === value }}
          onPress={() => onChange(i)}
          style={[styles.segment, continuous, i === value && { backgroundColor: colors.surface3 }]}>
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
  topSide: { flex: 1, flexDirection: 'row', gap: 8 },
  topTitle: { color: colors.text, fontSize: 17, fontWeight: '700', letterSpacing: -0.17 },
  segments: { flexDirection: 'row', gap: 2, padding: 3, borderRadius: 15, backgroundColor: colors.surface },
  segment: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  segmentText: { fontSize: 15, fontWeight: '600' },
});
