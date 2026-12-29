import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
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
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 60 }}>
        {!term && trending.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}>
            {trending.map((word) => (
              <Touch key={word} onPress={() => setText(word)} style={styles.chip}><Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.chipText}>{word}</Text></Touch>
            ))}
          </ScrollView>
        )}
        {!term && trending.length > 2 && (
          <>
            <Text accessibilityRole="header" style={styles.heading}>{t.topSearches}</Text>
            <Podium words={trending} onPick={setText} />
          </>
        )}
        {data && term ? data.users.map((person) => <PersonRow key={person.id} person={person} />) : null}
        {data && term && data.packs.length > 0 ? (
          <>
            <Text style={styles.heading}>{t.packs}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 16 }}>
              {data.packs.map((pack) => <PublicPackCard key={pack.id} pack={pack} width={(width - gutter * 2 - 12) / 2} />)}
            </View>
          </>
        ) : null}
        {characters.length > 0 && (
          <>
            <Text style={styles.heading}>{t.characters}</Text>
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
          </>
        )}
        {nothing && (
          <Empty character="hayalet" face="saskin" title={t.nobodyMade} body={t.beFirst} style={{ paddingTop: 30 }}>
            <Button icon="plus" label={t.makeSticker} onPress={() => router.navigate('/create')} />
          </Empty>
        )}
        {term && error && !data ? <LoadState error={error} retry={refetch} /> : null}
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
  heading: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 18, marginBottom: 12 },
  cell: { borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
