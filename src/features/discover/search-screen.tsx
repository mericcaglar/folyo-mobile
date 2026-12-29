import { router } from 'expo-router';
import { type ReactNode, useDeferredValue, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { PersonRow } from '@/features/people/person-row';
import { startDraft } from '@/features/draft/store';
import { useConfig } from '@/shared/api/config';
import { characterColor, CHARACTERS } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Empty } from '@/shared/ui/empty';
import { Icon } from '@/shared/ui/icon';
import { Button } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { Touch } from '@/shared/ui/touch';
import { useSearch } from './api';
import { LoadState } from './load-state';
import { PublicPackCard } from './pack-card';
import { matchCharacters } from './match-characters';
import { Podium } from './podium';

/** Başlıklar da satırdır; liste onları arama kutusunun altında tutar. */
type SearchRow = { key: string; heading?: string; body?: ReactNode };

export function SearchScreen() {
  const t = useStrings();
  const { width } = useWindowDimensions();
  const [text, setText] = useState('');
  const term = useDeferredValue(text.trim());
  const { data, error, isFetching, refetch } = useSearch(term);
  const trending = useConfig().data?.trendingSearches ?? [];
  const characters = matchCharacters(term, CHARACTERS.map(({ id }) => ({ id, name: t.characterNames[id] })));
  const cell = (width - gutter * 2 - 18) / 3;
  const nothing = term && data && !isFetching && !data.packs.length && !data.users.length && !characters.length;

  const rows: SearchRow[] = [];
  if (!term && trending.length > 0) {
    rows.push({ key: 'words', body: (
      <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}>
        {trending.map((word) => (
          <Touch key={word} onPress={() => setText(word)} style={styles.chip}><Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.chipText}>{word}</Text></Touch>
        ))}
      </ScrollView>
    ) });
  }
  if (!term && trending.length > 2) rows.push({ key: 'top', heading: t.topSearches }, { key: 'podium', body: <Podium words={trending} onPick={setText} /> });
  if (term && data && data.users.length > 0) rows.push({ key: 'people', body: data.users.map((person) => <PersonRow key={person.id} person={person} />) });
  if (term && data && data.packs.length > 0) {
    rows.push({ key: 'packs', heading: t.packs }, { key: 'packList', body: (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 16 }}>
        {data.packs.map((pack) => <PublicPackCard key={pack.id} pack={pack} width={(width - gutter * 2 - 12) / 2} />)}
      </View>
    ) });
  }
  if (characters.length > 0) {
    rows.push({ key: 'characters', heading: t.characters }, { key: 'characterList', body: (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
        {characters.map((c) => (
          <Touch
            key={c.id} accessibilityLabel={c.name} style={[styles.cell, continuous, { width: cell, height: cell }]}
            onPress={() => {
              startDraft({ character: c.id, color: characterColor(c.id) });
              router.push('/editor');
            }}>
            <Character id={c.id} face="gulen" size={cell * 0.84} />
          </Touch>
        ))}
      </View>
    ) });
  }
  if (nothing) {
    rows.push({ key: 'nothing', body: (
      <Empty character="uzayli" face="saskin" title={t.nobodyMade} body={t.beFirst} style={{ paddingTop: 30 }}>
        <Button icon="auto" label={t.aiCardBody} onPress={() => router.push({ pathname: '/ai', params: { prompt: term } })} />
      </Empty>
    ) });
  }
  if (term && error && !data) rows.push({ key: 'error', body: <LoadState error={error} retry={refetch} /> });

  return (
    <Screen style={{ paddingBottom: 0 }}>
      <View style={styles.top}>
        <View style={[styles.field, continuous]}>
          <Icon name="search" size={20} color={colors.textSecondary} />
          <TextInput
            autoFocus autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing"
            accessibilityLabel={t.search} placeholder={t.searchPlaceholder} placeholderTextColor={colors.placeholder}
            value={text} onChangeText={setText} style={styles.input}
          />
        </View>
        <Touch onPress={() => router.back()} style={styles.cancel}><Text style={styles.cancelText}>{t.cancel}</Text></Touch>
      </View>
      <ScrollView
        stickyHeaderIndices={rows.flatMap((row, i) => (row.heading ? [i] : []))}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 60 }}>
        {rows.map(({ key, heading, body }) => (heading
          ? <View key={key} style={styles.heading}><Text accessibilityRole="header" style={styles.headingText}>{heading}</Text></View>
          : <View key={key}>{body}</View>))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  field: { flex: 1, height: 50, borderRadius: 25, backgroundColor: colors.surface2, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 16 },
  input: { flex: 1, color: colors.text, fontSize: 17, fontWeight: '600', paddingVertical: 0 },
  cancel: { minHeight: 44, justifyContent: 'center' },
  cancelText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  chip: { height: 44, maxWidth: 220, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.surface2, justifyContent: 'center' },
  chipText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  heading: { marginHorizontal: -gutter, paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 12, backgroundColor: colors.background },
  headingText: { color: colors.text, fontSize: 20, fontWeight: '800' },
  cell: { borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
