import { Image } from 'expo-image';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { ATLAS_GRID, atlasCell, FACES, type CharacterId, type FaceId } from '@/shared/characters';

export function Character({
  id, face = 'normal', size, style,
}: { id: CharacterId; face?: FaceId; size: number; style?: StyleProp<ViewStyle> }) {
  const { column, row } = atlasCell(id);
  return (
    <View style={[{ width: size, height: size, overflow: 'hidden' }, style]} pointerEvents="none">
      <Image
        source={FACES[face]}
        style={{
          position: 'absolute', width: size * ATLAS_GRID, height: size * ATLAS_GRID, left: -column * size, top: -row * size,
        }}
      />
    </View>
  );
}
