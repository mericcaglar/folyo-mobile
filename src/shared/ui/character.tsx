import { Image } from 'expo-image';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { faceImage, type CharacterId, type FaceId } from '@/shared/characters';

export function Character({
  id, face = 'normal', size, style,
}: { id: CharacterId; face?: FaceId; size: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: size, height: size, overflow: 'hidden' }, style]} pointerEvents="none">
      <Image source={faceImage(id, face)} style={{ width: size, height: size }} />
    </View>
  );
}
