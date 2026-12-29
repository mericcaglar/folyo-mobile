import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { dropIn, liftOut } from '@/shared/motion';
import { colors } from '@/shared/theme';
import { Icon } from './icon';

const useToast = create<{ message: string | null; done: boolean; count: number }>(() => ({ message: null, done: false, count: 0 }));

function show(message: string, done: boolean) {
  useToast.setState((s) => ({ message, done, count: s.count + 1 }));
  AccessibilityInfo.announceForAccessibility(message);
}

export const toast = (message: string) => show(message, false);
/** Olup biten iş için; başında onay işareti durur. */
export const toastDone = (message: string) => show(message, true);

export function ToastHost() {
  const { message, done, count } = useToast();
  const { top } = useSafeAreaInsets();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => useToast.setState({ message: null }), 2400);
    return () => clearTimeout(timer);
  }, [message, count]);
  if (!message) return null;
  return (
    <Animated.View key={count} entering={dropIn()} exiting={liftOut} pointerEvents="none" style={[styles.pill, done && { paddingLeft: 15 }, { top: top + 8 }]}>
      {done && <Icon name="check" size={19} weight={3} color={colors.background} />}
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: { position: 'absolute', alignSelf: 'center', maxWidth: '90%', minHeight: 46, borderRadius: 23, paddingHorizontal: 20, paddingVertical: 12, backgroundColor: colors.text, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, boxShadow: '0 12px 30px rgba(0,0,0,0.5)' },
  text: { color: colors.background, flexShrink: 1, fontSize: 15, fontWeight: '700', textAlign: 'center' },
});
