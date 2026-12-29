import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { draftPreview, type SavedDraft, useSavedDrafts } from '@/features/draft/saved';
import { resumeDraft } from '@/features/draft/store';
import { useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { text } from '@/shared/ui/primitives';
import { Touch } from '@/shared/ui/touch';

/** Yarım kalan sticker'lar. Hiç yoksa yer kaplamaz. */
export function DraftsRow() {
  const t = useStrings();
  const drafts = useSavedDrafts((s) => s.drafts);
  if (!drafts.length) return null;
  const open = (draft: SavedDraft) => {
    resumeDraft(draft);
    router.push('/editor');
  };
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={text.strong}>{t.drafts}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ paddingHorizontal: gutter, gap: 10 }}>
        {drafts.map((draft) => (
          <Touch key={draft.id} accessibilityLabel={t.openDraft} onPress={() => open(draft)} style={[styles.draft, continuous]}>
            <Image source={{ uri: draftPreview(draft.id) }} contentFit="contain" style={{ width: 78, height: 78 }} />
          </Touch>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  draft: { width: 96, height: 96, borderRadius: 24, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
});
