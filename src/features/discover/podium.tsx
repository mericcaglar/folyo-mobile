import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { characterColor, CHARACTERS } from '@/shared/characters';
import { FOILS, type FoilId } from '@/shared/foils';
import { useStrings } from '@/shared/i18n';
import { mix } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Floating } from '@/shared/ui/living';
import { StrokedTitle } from '@/shared/ui/stroked-title';
import { Touch } from '@/shared/ui/touch';
import { matchCharacters } from './match-characters';

type Step = { place: number; height: number; block: number; foil: FoilId; number: number; art: number };
/** Soldan sağa: ikinci, birinci, üçüncü. */
const STEPS: Step[] = [
  { place: 2, height: 198, block: 92, foil: 'gumus', number: 40, art: 116 },
  { place: 1, height: 264, block: 132, foil: 'altin', number: 58, art: 142 },
  { place: 3, height: 164, block: 72, foil: 'bakir', number: 29, art: 108 },
];

/** En çok aranan üç kelime; üstlerinde kelimeye uyan karakter durur. */
export function Podium({ words, onPick }: { words: string[]; onPick: (word: string) => void }) {
  const t = useStrings();
  const names = CHARACTERS.map(({ id }) => ({ id, name: t.characterNames[id] }));
  return (
    <View style={styles.row}>
      {STEPS.map(({ place, height, block, foil, number, art }) => {
        const word = words[place - 1];
        const id = matchCharacters(word, names)[0]?.id ?? 'hayalet';
        return (
          <Touch key={place} accessibilityLabel={`${place}. ${word}`} onPress={() => onPick(word)} style={{ flex: 1, height, alignItems: 'center' }}>
            {place === 1 && <View style={styles.glow}><Glow color={characterColor(id)} opacity={0.5} y="50%" width="50%" /></View>}
            <Floating style={{ zIndex: 1 }}><Character id={id} face="gulen" size={art} /></Floating>
            <View style={[styles.block, { height: block }]}>
              <Image source={FOILS[foil].whole} contentFit="fill" style={styles.foil} />
              <StrokedTitle width={90} size={number} stroke={mix(FOILS[foil].color, '#000000', 0.72)}>{String(place)}</StrokedTitle>
              <Text numberOfLines={1} maxFontSizeMultiplier={1} style={styles.word}>{word}</Text>
            </View>
          </Touch>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 8, paddingBottom: 14 },
  glow: { position: 'absolute', left: -40, right: -40, top: -30, height: 210 },
  block: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 7 },
  foil: { position: 'absolute', left: '-10%', top: '-30%', width: '120%', height: '165%' },
  word: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 4, paddingHorizontal: 6 },
});
