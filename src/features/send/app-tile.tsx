import { LinearGradient } from 'expo-linear-gradient';
import type { StyleProp, ViewStyle } from 'react-native';

import { continuous } from '@/shared/theme';
import { Icon, type IconName } from '@/shared/ui/icon';
import type { Target } from './targets';

const LOOK: Record<Target, { icon: IconName; colors: [string, string]; scale: number }> = {
  whatsapp: { icon: 'whatsapp', colors: ['#5BE77B', '#1FBF50'], scale: 0.66 },
  telegram: { icon: 'telegram', colors: ['#37BBFE', '#007DBB'], scale: 0.7 },
  imessage: { icon: 'imessage', colors: ['#5BF675', '#0CBD2A'], scale: 0.78 },
  other: { icon: 'share', colors: ['#5A5A63', '#44444C'], scale: 0.54 },
};

/** Ana ekrandaki uygulama simgesine benzeyen kutu. */
export function AppTile({ target, size, style }: { target: Target; size: number; style?: StyleProp<ViewStyle> }) {
  const { icon, colors, scale } = LOOK[target];
  return (
    <LinearGradient colors={colors} style={[{ width: size, height: size, borderRadius: size * 0.27, alignItems: 'center', justifyContent: 'center' }, continuous, style]}>
      <Icon name={icon} size={size * scale} color="#FFFFFF" />
    </LinearGradient>
  );
}
