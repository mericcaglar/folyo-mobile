import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CHARACTERS, type CharacterGroup, FACE_IDS, type FaceId } from '@/shared/characters';
import { haptic } from '@/shared/haptics';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Empty } from '@/shared/ui/empty';
import { Icon } from '@/shared/ui/icon';
import { Body, IconButton, Title } from '@/shared/ui/primitives';
import { ScrollHeader, Shrinking, useScrollHeader } from '@/shared/ui/scroll-header';
import { Touch } from '@/shared/ui/touch';
import { useCharacterAccess } from './access';
import { ClosetShelf } from './closet-shelf';
import { pulses } from './pulses';

type Item = (typeof CHARACTERS)[number];
type Row = 'intro' | 'filters' | 'empty' | Item[];
const GROUPS: (CharacterGroup | null)[] = [null, 'hayvanlar', 'yemek', 'fantastik'];
const COLUMNS = 3;
/** Listede raflardan önceki satırlar. */
const HEAD = 2;
/** Yüz değişince ilk tıktan sonra dalgayla gelen tıklar (ms). */
const WAVE_TICKS = [55, 110, 165];

const inRows = (items: Item[]) => Array.from({ length: Math.ceil(items.length / COLUMNS) }, (_, i) => items.slice(i * COLUMNS, (i + 1) * COLUMNS));

export function ClosetScreen() {
  const t = useStrings();
  const language = useLanguage();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cell = (width - gutter * 2) / COLUMNS;
  const { scroll, onScroll } = useScrollHeader();
  /** Süzgeç satırı bu kadar kayınca üstte sabitlenir; yüzler o sırada küçülür. */
  const stuckAt = useSharedValue(1000);
  const small = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(scroll.get(), [stuckAt.get() - 24, stuckAt.get()], [1, 0.84], 'clamp') }] }));
  const still = useReducedMotion();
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

  const stopTicks = useRef<(() => void) | null>(null);
  useEffect(() => () => stopTicks.current?.(), []);
  const changeFace = (next: FaceId) => {
    if (next === face) return;
    setFace(next);
    stopTicks.current?.();
    if (!still) stopTicks.current = pulses(WAVE_TICKS, haptic.select);
  };

  const renderRow = ({ item: row, index }: { item: Row; index: number }) => {
    if (row === 'intro') {
      return (
        <View style={{ paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 6 }}>
          <Shrinking scroll={scroll}><Title size={28}>{t.characters}</Title></Shrinking>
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
        <View onLayout={(event) => stuckAt.set(event.nativeEvent.layout.y)} style={styles.filters}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.strip}>
            {FACE_IDS.map((id) => (
              <Touch
                key={id} feedback="select" accessibilityRole="radio" accessibilityLabel={t.faceNames[id]} accessibilityState={{ checked: id === face }}
                onPress={() => changeFace(id)} style={[styles.face, id === face && { borderColor: colors.text }]}>
                <Animated.View style={small}><Character id="kedi" face={id} size={46} /></Animated.View>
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
      <ClosetShelf
        items={row} first={(index - HEAD) * COLUMNS} face={face} cell={cell} isLocked={isLocked}
        onPick={(id) => open(id, () => router.push({ pathname: '/characters/[id]', params: { id, face } }))}
      />
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollHeader
        inline scroll={scroll} title={t.characters}
        left={<IconButton name="back" label={t.back} onPress={() => router.back()} />}
      />
      <Animated.FlatList
        data={rows} keyExtractor={(row: Row) => (typeof row === 'string' ? row : row[0].id)} renderItem={renderRow}
        onScroll={onScroll} scrollEventThrottle={16} stickyHeaderIndices={[1]} initialNumToRender={8} windowSize={7}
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
  face: { width: 56, height: 56, borderRadius: 28, borderWidth: 2.5, borderColor: 'transparent', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  chip: { minHeight: 44, borderRadius: 22, paddingHorizontal: 17, justifyContent: 'center', backgroundColor: colors.surface },
  chipText: { color: colors.text, fontSize: 15, fontWeight: '600' },
});
