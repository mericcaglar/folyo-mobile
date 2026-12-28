import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { KeyboardAvoidingView } from 'react-native';
import Animated from 'react-native-reanimated';

import { useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { IconButton } from './primitives';
import { ScrollHeader, useHeaderHeight, useScrollHeader } from './scroll-header';

/** Geri düğmesi, başlık ve altından kayan içerik. */
export function ListScreen({ title, late = false, right, children }: {
  title: string; right?: ReactNode; children: ReactNode;
  /** Sayfanın kendi büyük başlığı var; çubuktaki ad kaydırınca gelir. */
  late?: boolean;
}) {
  const t = useStrings();
  const top = useHeaderHeight();
  const { scroll, onScroll } = useScrollHeader();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 20, paddingTop: top + 8, paddingHorizontal: gutter, paddingBottom: 50 }}>
        {children}
      </Animated.ScrollView>
      <ScrollHeader always={!late} scroll={scroll} title={title} left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} right={right} />
    </KeyboardAvoidingView>
  );
}
