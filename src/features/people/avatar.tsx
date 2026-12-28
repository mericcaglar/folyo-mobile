import { Image } from 'expo-image';
import { View } from 'react-native';

import { CHARACTERS } from '@/shared/characters';
import { colors } from '@/shared/theme';
import { Character } from '@/shared/ui/character';

/** Fotoğrafı olmayana adından hep aynı çıkan bir karakter verilir. */
export function Avatar({ url, name, size }: { url: string | null; name: string; size: number }) {
  const seed = Array.from(name).reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
      {url
        ? <Image source={{ uri: url }} contentFit="cover" transition={120} style={{ width: size, height: size }} />
        : <Character id={CHARACTERS[seed % CHARACTERS.length].id} face="gulen" size={size * 0.84} />}
    </View>
  );
}
