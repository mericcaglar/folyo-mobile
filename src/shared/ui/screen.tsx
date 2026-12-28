import { type ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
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
  // iPhone alttaki çizginin payını sayfaya kendisi ekler; iki kez eklenmesin.
  const bottom = Platform.OS === 'ios' && insets.bottom > 0 ? 8 : Math.max(insets.bottom, 16) + 8;
  return (
    <View collapsable={false} style={{ backgroundColor: colors.sheet, padding: gutter, paddingTop: 32, paddingBottom: bottom, gap: 10 }}>
      {/* react-native-screens gövdenin doğrudan içinde ya da ilk çocuklar boyunca bulduğu kaydırma alanını sayfanın listesi
          sayıp boyunu değiştirir. Gövde ayrı katman kalır, aramayı da bu boş görünüm durdurur; yatay sıralar bozulmaz. */}
      <View collapsable={false} pointerEvents="none" style={{ position: 'absolute' }} />
      {children}
    </View>
  );
}
