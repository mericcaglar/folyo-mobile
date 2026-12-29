import { Image } from 'expo-image';
import { View } from 'react-native';

import { CHARACTERS } from '@/shared/characters';
import { colors } from '@/shared/theme';
import { Character } from '@/shared/ui/character';

/** Fotoğrafı olmayana adından hep aynı çıkan bir karakter verilir. */
export function Avatar({ url, name, size, bare }: {
  url: string | null; name: string; size: number;
  /** Karakter daire içine alınmaz; kendi başına durur. */
  bare?: boolean;
}) {
  const seed = Array.from(name).reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  const character = CHARACTERS[seed % CHARACTERS.length].id;
  if (bare && !url) return <Character id={character} face="gulen" size={size} />;
  if (bare) return <View style={{ borderRadius: size, borderWidth: 5, borderColor: '#FFFFFF' }}><Avatar url={url} name={name} size={size * 0.86} /></View>;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
      {url
        ? <Image source={{ uri: url }} cachePolicy="memory-disk" contentFit="cover" transition={{ duration: 120, skipOnCacheHit: 'memory' }} style={{ width: size, height: size }} />
        : <Character id={character} face="gulen" size={size * 0.84} />}
    </View>
  );
}
