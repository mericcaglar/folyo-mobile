import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { colors, continuous, fonts, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { FoilFill } from '@/shared/ui/living';
import { Raised, Shine, Tilting, useTilt } from '@/shared/ui/tilt';

const HEIGHT = 212;

/** folyo+ kartı; elde döner, üstünden ışık geçer. */
export function PlusCard({ plan, state }: { plan: string; state: string | null }) {
  const { x, y, pan, sensor } = useTilt(350, HEIGHT);
  return (
    <GestureDetector gesture={pan}>
      <View accessible accessibilityLabel={['folyo+', plan, state].filter(Boolean).join(', ')} style={{ paddingHorizontal: gutter }}>
        {sensor}
        <Tilting x={x} y={y} style={[styles.card, continuous]}>
          <FoilFill duration={6000} />
          <Text maxFontSizeMultiplier={1.1} style={styles.word}>folyo+</Text>
          <View style={{ paddingRight: 130 }}>
            <Text maxFontSizeMultiplier={1.3} style={styles.plan}>{plan}</Text>
            {state && <Text maxFontSizeMultiplier={1.3} style={styles.state}>{state}</Text>}
          </View>
          <Raised x={x} y={y}><Character id="kedi" face="havali" size={168} style={styles.character} /></Raised>
          <Shine x={x} opacity={0.55} />
        </Tilting>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: HEIGHT, borderRadius: 32, padding: 22, justifyContent: 'space-between', overflow: 'hidden' },
  word: { color: colors.background, fontFamily: fonts.display, fontSize: 34, letterSpacing: -2.4 },
  plan: { color: colors.background, fontSize: 17, fontWeight: '700' },
  state: { color: colors.background, fontSize: 14, fontWeight: '600' },
  character: { position: 'absolute', right: -12, bottom: -30, transform: [{ rotate: '6deg' }] },
});
