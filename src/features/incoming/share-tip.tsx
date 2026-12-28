import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { usePacks } from '@/features/packs/store';
import { useStrings } from '@/shared/i18n';
import { storage } from '@/shared/storage';
import { colors } from '@/shared/theme';
import { Body, Button, text, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';

const useShown = create<{ shown: boolean }>()(persist((): { shown: boolean } => ({ shown: false }), { name: 'share-tip', storage }));
const DELAY = 700;

/** İlk paketini yapan kişi yeniden sticker yapmaya gelince bir kez çıkar. Adımlar iPhone'un Paylaş menüsünü anlatır. */
export function useShareTip() {
  const hasPack = usePacks((s) => s.packs.length > 0);
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'ios' || !hasPack || useShown.getState().shown) return;
      const timer = setTimeout(() => {
        useShown.setState({ shown: true });
        router.push('/share-tip');
      }, DELAY);
      return () => clearTimeout(timer);
    }, [hasPack]),
  );
}

export function ShareTipSheet() {
  const t = useStrings();
  return (
    <SheetBody>
      <Title size={26}>{t.shareTipTitle}</Title>
      <Body>{t.shareTipBody}</Body>
      <View style={{ gap: 14, marginVertical: 14 }}>
        {t.shareTipSteps.map((step, i) => (
          <View key={step} style={styles.row}>
            <View style={styles.number}><Text maxFontSizeMultiplier={1.2} style={styles.numberText}>{i + 1}</Text></View>
            <Text style={[text.strong, { flex: 1 }]}>{step}</Text>
          </View>
        ))}
      </View>
      <Button label={t.ok} onPress={() => router.back()} />
    </SheetBody>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  number: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  numberText: { color: colors.text, fontSize: 16, fontWeight: '800' },
});
