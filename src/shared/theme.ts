import { Platform } from 'react-native';

export const colors = {
  background: '#0F0F11',
  surface: '#1A1A1D',
  surface2: '#252529',
  surface3: '#34343A',
  selected: '#4A4A52',
  sheet: '#1C1C20',
  text: '#F5F5F7',
  textSecondary: '#A3A3AB',
  textSoft: '#D6D6DC',
  placeholder: '#8E8E96',
  success: '#30D158',
  dangerSurface: '#3A1518',
  dangerText: '#FF8A85',
} as const;

export const fonts = {
  heading: 'Unbounded_800ExtraBold',
  display: 'Unbounded_900Black',
  hand: 'Caveat_700Bold',
} as const;

export const hologram = ['#B8F3E6', '#BBD5FF', '#E3C4FF', '#FFC6E6', '#FFE4B5', '#C9F7D2'] as const;

export const gutter = 20;
export const continuous = Platform.OS === 'ios' ? ({ borderCurve: 'continuous' } as const) : {};

/** Karışım: `amount` 0 ise `hex`, 1 ise `target`. */
export function mix(hex: string, target: string, amount: number) {
  const read = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [read(hex), read(target)];
  return `#${a
    .map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, '0'))
    .join('')}`;
}
