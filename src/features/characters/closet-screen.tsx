import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CHARACTERS, type CharacterGroup, FACE_IDS, type FaceId } from '@/shared/characters';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, gutter, hologram, mix } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Empty } from '@/shared/ui/empty';
import { Icon } from '@/shared/ui/icon';
import { Body, IconButton, Title } from '@/shared/ui/primitives';
import { ScrollHeader, Shrinking, useScrollHeader } from '@/shared/ui/scroll-header';
import { Touch } from '@/shared/ui/touch';
import { useCharacterAccess } from './access';

type Item = (typeof CHARACTERS)[number];
type Row = 'intro' | 'filters' | 'empty' | Item[];
const GROUPS: (CharacterGroup | null)[] = [null, 'hayvanlar', 'yemek', 'fantastik'];
const COLUMNS = 3;
const GAP = 9;

const inRows = (items: Item[]) => Array.from({ length: Math.ceil(items.length / COLUMNS) }, (_, i) => items.slice(i * COLUMNS, (i + 1) * COLUMNS));

export function ClosetScreen() {
  const t = useStrings();
  const language = useLanguage();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cell = (width - gutter * 2 - GAP * (COLUMNS - 1)) / COLUMNS;
  const header = useScrollHeader();
  const { isLocked, open } = useCharacterAccess();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<CharacterGroup | null>(null);
  const [face, setFace] = useState<FaceId>('gulen');

  const rows = useMemo<Row[]>(() => {
    const wanted = query.trim().toLocaleLowerCase(language);
    const found = CHARACTERS.filter((c) =>
      (!group || c.group === group) && t.characterNames[c.id].toLocaleLowerCase(language).includes(wanted));
    return ['intro', 'filters', ...(found.length ? inRows(found) : (['empty'] as const))];
  }, [query, group, language, t]);

  const renderRow = ({ item: row }: { item: Row }) => {
    if (row === 'intro') {
      return (
        <View style={{ paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 6 }}>
          <Shrinking scroll={header.scroll}><Title size={28}>{t.characters}</Title></Shrinking>
          <Body style={{ marginTop: 5 }}>{t.closetBody}</Body>
          <View style={[styles.search, continuous]}>
            <Icon name="search" size={20} color={colors.textSecondary} />
            <TextInput
              accessibilityLabel={t.searchCharacters} placeholder={t.searchCharacters} placeholderTextColor={colors.placeholder}
              value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" style={styles.input}
            />
          </View>
        </View>
      );
    }
    if (row === 'filters') {
      return (
        <View style={styles.filters}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.strip}>
            {FACE_IDS.map((id) => (
              <Touch
                key={id} feedback="select" accessibilityRole="radio" accessibilityLabel={t.faceNames[id]} accessibilityState={{ checked: id === face }}
                onPress={() => setFace(id)} style={[styles.face, id === face && { borderColor: colors.text }]}>
                <Character id="kedi" face={id} size={44} />
              </Touch>
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.strip, { gap: 8 }]}>
            {GROUPS.map((id) => {
              const on = id === group;
              return (
                <Touch
                  key={id ?? 'all'} feedback="select" accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setGroup(id)}
                  style={[styles.chip, on && { backgroundColor: colors.text }]}>
                  <Text maxFontSizeMultiplier={1.3} style={[styles.chipText, on && { color: colors.background }]}>{t.characterGroups[id ?? 'hepsi']}</Text>
                </Touch>
              );
            })}
          </ScrollView>
        </View>
      );
    }
    if (row === 'empty') return <View style={{ paddingTop: 30, paddingHorizontal: gutter }}><Empty character="hayalet" face="saskin" title={t.noCharacter} /></View>;
    return (
      <View style={{ flexDirection: 'row', gap: GAP, paddingHorizontal: gutter, marginBottom: GAP }}>
        {row.map((c) => {
          const locked = isLocked(c.id);
          return (
            <Touch
              key={c.id} accessibilityLabel={locked ? `${t.characterNames[c.id]}, ${t.locked}` : t.characterNames[c.id]}
              onPress={() => open(c.id, () => router.push({ pathname: '/characters/[id]', params: { id: c.id, face } }))}
              style={[styles.card, continuous, { width: cell, backgroundColor: mix(c.color, colors.surface, 0.6) }]}>
              <Character id={c.id} face={face} size={96} />
              <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.name}>{t.characterNames[c.id]}</Text>
              {locked && (
                <LinearGradient colors={hologram} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.lock}>
                  <Icon name="lock" size={15} color={colors.background} />
                </LinearGradient>
              )}
            </Touch>
          );
        })}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollHeader
        inline scroll={header.scroll} title={t.characters}
        left={<IconButton name="back" label={t.back} onPress={() => router.back()} />}
      />
      <Animated.FlatList
        data={rows} keyExtractor={(row: Row) => (typeof row === 'string' ? row : row[0].id)} renderItem={renderRow}
        onScroll={header.onScroll} scrollEventThrottle={16} stickyHeaderIndices={[1]} initialNumToRender={8} windowSize={7}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  search: { marginTop: 14, height: 48, borderRadius: 24, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 16 },
  input: { flex: 1, color: colors.text, fontSize: 17, fontWeight: '600', paddingVertical: 0 },
  filters: { backgroundColor: colors.background, paddingVertical: 8, marginBottom: 4, gap: 9 },
  strip: { paddingHorizontal: gutter, gap: 6 },
  face: { width: 54, height: 54, borderRadius: 27, borderWidth: 2.5, borderColor: 'transparent', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  chip: { minHeight: 44, borderRadius: 22, paddingHorizontal: 17, justifyContent: 'center', backgroundColor: colors.surface },
  chipText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  card: { height: 132, borderRadius: 28, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  name: { color: colors.text, fontSize: 13, fontWeight: '600' },
  lock: { position: 'absolute', right: 9, top: 9, width: 27, height: 27, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
