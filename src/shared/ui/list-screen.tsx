import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView } from 'react-native';

import { useStrings } from '@/shared/i18n';
import { IconButton, TopBar } from './primitives';
import { Screen } from './screen';

/** Geri düğmesi, başlık ve kaydırılan içerik. */
export function ListScreen({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  const t = useStrings();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Screen style={{ paddingBottom: 0 }}>
        <TopBar left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} title={title} right={right} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 20, paddingTop: 14, paddingBottom: 50 }}>
          {children}
        </ScrollView>
      </Screen>
    </KeyboardAvoidingView>
  );
}
