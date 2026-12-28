import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import type { CharacterId, FaceId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { colors } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { FoilBag } from '@/shared/ui/foil-bag';

type Bag = [CharacterId, FaceId, string];
const WALL: Bag[][] = [
  [['avokado', 'kizgin', '#1FA36B'], ['penguen', 'hasta', '#2F7BFF'], ['ayi', 'asik', '#FF5C8A'], ['robot', 'havali', '#7A5CFF'], ['limon', 'kahkaha', '#FF9F1C']],
  [['panda', 'havali', '#FF6A2B'], ['horoz', 'kizgin', '#E5484D'], ['tavsan', 'gulen', '#7C7CFF'], ['burger', 'aglayan', '#1FA36B'], ['uzayli', 'kahkaha', '#FF5C8A']],
];
const WIDTH = 112;
const GAP = 12;
const DURATION = [46_000, 58_000];

/** Sıra iki kez yan yana durur; bir boy kayınca başa döndüğü anlaşılmaz. */
function Belt({ bags, duration, reverse }: { bags: Bag[]; duration: number; reverse: boolean }) {
  const t = useStrings();
  const still = useReducedMotion();
  const length = bags.length * (WIDTH + GAP);
  const x = useSharedValue(0);
  useEffect(() => {
    if (!still) x.set(withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1));
  }, [still, duration, x]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -length * (reverse ? 1 - x.get() : x.get()) }] }));
  return (
    <Animated.View style={[{ flexDirection: 'row', gap: GAP, width: length * 2 }, slide]}>
      {[...bags, ...bags].map(([id, face, color], i) => (
        <FoilBag key={i} width={WIDTH} color={color} title={t.characterNames[id]}>
          <Character id={id} face={face} size={83} />
        </FoilBag>
      ))}
    </Animated.View>
  );
}

/** folyo+ ekranının üstünde durmadan akan paketler. */
export function BagWall() {
  return (
    <View style={styles.wall} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {WALL.map((bags, i) => <Belt key={i} bags={bags} duration={DURATION[i]} reverse={i === 1} />)}
      <LinearGradient colors={['rgba(15,15,17,0.25)', 'rgba(15,15,17,0)', 'rgba(15,15,17,0.72)', colors.background]} locations={[0, 0.3, 0.72, 1]} style={styles.shade} />
    </View>
  );
}

const styles = StyleSheet.create({
  wall: { position: 'absolute', left: -60, right: -60, top: -34, height: 370, gap: GAP, transform: [{ rotate: '-9deg' }] },
  shade: { position: 'absolute', left: -40, right: -40, top: 0, height: 420, transform: [{ rotate: '9deg' }] },
});
