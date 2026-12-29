import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { type CharacterId, CHARACTERS, type FaceId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Holo } from '@/shared/ui/holo';
import { Icon } from '@/shared/ui/icon';
import { Swap } from '@/shared/ui/living';
import { Touch } from '@/shared/ui/touch';

const HEIGHT = 158;
const BOARD = 34;
const WOOD = ['#EDE7FF', '#8F89A8', '#3C3A48', '#2A2933', '#17171C', '#1F1E26', '#0B0B0D'] as const;
const GRAIN = [0, 2 / BOARD, 3 / BOARD, 13 / BOARD, 14 / BOARD, 32 / BOARD, 1] as const;

/** Dalga bu kadar karakterde bir baştan başlar. */
const WAVE = 15;
const WAVE_STEP = 26;

/** Yüz değişince sırası gelen karakter değişir; dolap baştan sona dalgalanır. */
function WavingCharacter({ id, face, order, size }: { id: CharacterId; face: FaceId; order: number; size: number }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(face);
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    if (shown === face) return;
    const timer = setTimeout(() => {
      setChanged(true);
      setShown(face);
    }, (order % WAVE) * WAVE_STEP);
    return () => clearTimeout(timer);
  }, [face, shown, order]);
  const art = <Character id={id} face={still ? face : shown} size={size} />;
  // İlk çizimde hareket yok; kaydırınca gelen raflar oynamasın.
  return changed ? <Swap on={shown}>{art}</Swap> : art;
}

/** Dolabın bir rafı: karakterler tahtanın üstünde durur, adları tahtanın önünde yazar. */
export function ClosetShelf({ items, first, face, cell, isLocked, onPick }: {
  items: (typeof CHARACTERS)[number][]; /** Raftaki ilk karakterin sırası. */ first: number; face: FaceId; cell: number;
  isLocked: (id: CharacterId) => boolean; onPick: (id: CharacterId) => void;
}) {
  const t = useStrings();
  const art = Math.min(116, cell);
  return (
    <View style={{ height: HEIGHT, marginBottom: 12 }}>
      <LinearGradient colors={WOOD} locations={GRAIN} style={styles.board} />
      <View style={{ flexDirection: 'row', paddingHorizontal: gutter }}>
        {items.map((c, i) => {
          const locked = isLocked(c.id);
          return (
            <Touch key={c.id} accessibilityLabel={locked ? `${t.characterNames[c.id]}, ${t.locked}` : t.characterNames[c.id]} onPress={() => onPick(c.id)} style={{ width: cell, height: HEIGHT }}>
              <View style={styles.glow}><Glow color={c.color} opacity={0.55} y="74%" width="56%" /></View>
              <View style={styles.shadow} />
              <View style={{ position: 'absolute', left: (cell - art) / 2, bottom: 23 }}><WavingCharacter id={c.id} face={face} order={first + i} size={art} /></View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={styles.name}>{t.characterNames[c.id]}</Text>
              {locked && <Holo style={styles.lock}><Icon name="lock" size={16} weight={2.6} color={colors.background} /></Holo>}
            </Touch>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { position: 'absolute', left: 0, right: 0, bottom: 0, height: BOARD },
  glow: { position: 'absolute', left: -10, right: -10, top: 0, bottom: BOARD - 4 },
  shadow: { position: 'absolute', left: '24%', right: '24%', bottom: 27, height: 4, borderRadius: 2, boxShadow: '0 0 7px 3px rgba(0,0,0,0.6)' },
  name: { position: 'absolute', left: 2, right: 2, bottom: 2, textAlign: 'center', color: '#E8E8EF', fontSize: 13, fontWeight: '700' },
  lock: { position: 'absolute', right: 9, top: 8, width: 29, height: 29, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
