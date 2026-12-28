import { type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import type { CharacterId, FaceId } from '@/shared/characters';
import { appear } from '@/shared/motion';
import { Character } from './character';
import { Floating } from './living';
import { Body, Title } from './primitives';

/** Boş, hata ve sonuç durumlarının ortak düzeni: karakter, başlık, açıklama, düğmeler. */
export function Empty({ character, face, title, body, size = 170, titleSize = 24, children, style }: {
  character: CharacterId; face: FaceId; title: string; body?: string; size?: number; titleSize?: number;
  children?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  const still = useReducedMotion();
  return (
    <View style={[{ alignItems: 'center', justifyContent: 'center', gap: 8 }, style]}>
      <Animated.View entering={still ? undefined : appear()}>
        <Floating><Character id={character} face={face} size={size} /></Floating>
      </Animated.View>
      <Title size={titleSize} style={{ textAlign: 'center' }}>{title}</Title>
      {body && <Body style={{ textAlign: 'center' }}>{body}</Body>}
      {children && <View style={{ alignSelf: 'stretch', gap: 9, marginTop: 14 }}>{children}</View>}
    </View>
  );
}
