import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { colors } from '@/shared/theme';

const useToast = create<{ message: string | null; count: number }>(() => ({ message: null, count: 0 }));

export function toast(message: string) {
  useToast.setState((s) => ({ message, count: s.count + 1 }));
  AccessibilityInfo.announceForAccessibility(message);
}

export function ToastHost() {
  const { message, count } = useToast();
  const { top } = useSafeAreaInsets();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => useToast.setState({ message: null }), 2400);
    return () => clearTimeout(timer);
  }, [message, count]);
  if (!message) return null;
  return (
    <Animated.View key={count} entering={FadeInUp.duration(220)} exiting={FadeOutUp.duration(160)} pointerEvents="none" style={[styles.pill, { top: top + 8 }]}>
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: { position: 'absolute', alignSelf: 'center', maxWidth: '90%', minHeight: 46, borderRadius: 23, paddingHorizontal: 20, paddingVertical: 12, backgroundColor: colors.text, justifyContent: 'center' },
  text: { color: colors.background, fontSize: 15, fontWeight: '600', textAlign: 'center' },
});
