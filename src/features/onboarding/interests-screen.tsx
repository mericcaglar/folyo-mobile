import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Character } from '@/shared/ui/character';
import { Icon } from '@/shared/ui/icon';
import { Screen } from '@/shared/ui/screen';
import { Touch } from '@/shared/ui/touch';
import { Body, Button, Title } from '@/shared/ui/primitives';
import type { CharacterId, FaceId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { useMe } from '@/features/people/api';
import { useSession, type InterestId } from '@/features/session/store';
import { colors, continuous, fonts } from '@/shared/theme';
import { Progress } from './progress';

const TILES: { id: InterestId; color: string; character: CharacterId; face: FaceId }[] = [
  { id: 'cats', color: '#414BAC', character: 'kedi', face: 'dil' },
  { id: 'office', color: '#227293', character: 'robot', face: 'kizgin' },
  { id: 'love', color: '#A11A2F', character: 'kalp', face: 'aglayan' },
  { id: 'family', color: '#882B18', character: 'cay', face: 'goz' },
  { id: 'sleepy', color: '#42607C', character: 'koala', face: 'uykulu' },
  { id: 'hungry', color: '#975F19', character: 'burger', face: 'gulen' },
  { id: 'cool', color: '#97691A', character: 'aslan', face: 'havali' },
  { id: 'romantic', color: '#7941A2', character: 'unicorn', face: 'asik' },
];

export function InterestsScreen() {
  const t = useStrings();
  const setInterests = useSession((s) => s.setInterests);
  const [chosen, setChosen] = useState<InterestId[]>([]);
  const { data: me, isError } = useMe();
  const [waiting, setWaiting] = useState(false);
  // Adı olan (silip yükleyen) ve internete ulaşamayan kişiye ad sorulmaz.
  const known = me !== undefined || isError;
  const go = () => router.push(me && !me.username ? '/onboarding/username' : '/onboarding/notifications');
  const next = (interests: InterestId[]) => {
    setInterests(interests);
    if (known) go();
    else setWaiting(true);
  };
  useEffect(() => {
    if (!waiting) return;
    const leave = () => {
      setWaiting(false);
      go();
    };
    const timer = setTimeout(leave, known ? 0 : 4000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnız cevap gelince ya da süre dolunca
  }, [waiting, known]);
  return (
    <Screen>
      <View style={styles.top}>
        <Progress step={1} />
        <Touch onPress={() => next([])} style={styles.skip}><Text style={styles.skipText}>{t.skip}</Text></Touch>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16 }}>
        <Title size={32}>{t.interestsTitle}</Title>
        <Body style={{ marginTop: 8, marginBottom: 18 }}>{t.interestsBody}</Body>
        <View style={styles.grid}>
          {TILES.map((tile) => {
            const on = chosen.includes(tile.id);
            return (
              <Touch
                key={tile.id}
                feedback="select"
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={t.interests[tile.id]}
                onPress={() => setChosen(on ? chosen.filter((id) => id !== tile.id) : [...chosen, tile.id])}
                style={[styles.tile, continuous, { backgroundColor: tile.color, borderColor: on ? colors.text : 'transparent' }]}>
                <Text style={styles.tileText}>{t.interests[tile.id]}</Text>
                <Character id={tile.character} face={tile.face} size={92} style={styles.tileImage} />
                {on && <View style={styles.check}><Icon name="check" size={16} color={colors.background} weight={3.2} /></View>}
              </Touch>
            );
          })}
        </View>
      </ScrollView>
      <Button
        disabled={waiting}
        tone={chosen.length ? 'primary' : 'secondary'}
        label={chosen.length ? t.interestsSome(chosen.length) : t.interestsNone}
        onPress={() => next(chosen)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 14 },
  skip: { minHeight: 44, justifyContent: 'center', paddingLeft: 8 },
  skipText: { color: colors.textSecondary, fontSize: 16, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexBasis: '46%', flexGrow: 1, height: 118, borderRadius: 26, borderWidth: 3, overflow: 'hidden', padding: 12 },
  tileText: { fontFamily: fonts.heading, color: '#FFFFFF', fontSize: 15, lineHeight: 19, letterSpacing: -0.6 },
  tileImage: { position: 'absolute', right: -4, bottom: -10 },
  check: { position: 'absolute', left: 10, bottom: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
});
