import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Character } from '@/shared/ui/character';
import { Body, Segments, text, Title } from '@/shared/ui/primitives';
import { useLanguage, useStrings } from '@/shared/i18n';
import { haptic } from '@/shared/haptics';
import { usePacks } from '@/features/packs/store';
import { updateSettings, useSettings } from '@/shared/settings';
import { colors, continuous, gutter } from '@/shared/theme';

export function ProfileScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const haptics = useSettings((s) => s.haptics);
  const language = useLanguage();
  const stickerCount = usePacks((s) => s.packs.reduce((sum, p) => sum + p.stickers.length, 0));
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingTop: insets.top + 10, paddingHorizontal: gutter, paddingBottom: insets.bottom + 90 }}>
      <Title size={32}>{t.profile}</Title>
      <View style={{ alignItems: 'center', marginVertical: 24, gap: 6 }}>
        <View style={styles.avatar}><Character id="uzayli" face="havali" size={104} /></View>
        <Title size={24} style={{ marginTop: 8 }}>{t.guest}</Title>
        <Text style={text.strong}>{t.stickers(stickerCount)}</Text>
        <Body style={{ textAlign: 'center' }}>{t.guestBody}</Body>
      </View>
      <View style={[styles.group, continuous]}>
        <View style={styles.row}>
          <Text style={text.strong}>{t.haptics}</Text>
          <Switch
            accessibilityLabel={t.haptics}
            value={haptics}
            trackColor={{ true: colors.success }}
            onValueChange={(on) => {
              updateSettings({ haptics: on });
              haptic.toggle();
            }}
          />
        </View>
        <View style={{ gap: 10 }}>
          <Text style={text.strong}>{t.language}</Text>
          <Segments
            options={['Türkçe', 'English']}
            value={language === 'tr' ? 0 : 1}
            onChange={(i) => updateSettings({ language: i === 0 ? 'tr' : 'en' })}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 124, height: 124, borderRadius: 62, backgroundColor: '#3A6B2A', alignItems: 'center', justifyContent: 'center' },
  group: { backgroundColor: colors.surface, borderRadius: 26, padding: 18, gap: 20 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
});
