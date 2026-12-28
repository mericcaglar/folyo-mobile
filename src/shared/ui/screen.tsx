import { type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, gutter } from '@/shared/theme';

export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        { flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 6, paddingBottom: Math.max(insets.bottom, 16) + 4, paddingHorizontal: gutter },
        style,
      ]}>
      {children}
    </View>
  );
}

/** Alttan açılan sayfaların gövdesi. */
export function SheetBody({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: colors.sheet, padding: gutter, paddingTop: 32, paddingBottom: Math.max(insets.bottom, 16) + 8, gap: 10 }}>
      {/* react-native-screens, ilk çocuklar boyunca bulduğu kaydırma alanını sayfanın listesi sayıp boyunu değiştirir;
          içerideki yatay sıralar kesilmesin diye aramayı bu boş görünüm durdurur. */}
      <View collapsable={false} pointerEvents="none" style={{ position: 'absolute' }} />
      {children}
    </View>
  );
}
