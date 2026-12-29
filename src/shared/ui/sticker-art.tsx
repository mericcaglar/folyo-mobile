import { Image } from 'expo-image';
import { View } from 'react-native';

/** Sticker resmi. Videodan gelen karedir; kesilmiş gibi dursun diye beyaz çerçeve alır. */
export function StickerArt({ uri, framed, size, still }: {
  uri: string; framed?: boolean; size: number;
  /** Hareketliyse ilk karede durur. */
  still?: boolean;
}) {
  if (!framed) return <Image source={{ uri }} autoplay={!still} contentFit="contain" transition={120} style={{ width: size, height: size }} />;
  const side = size * 0.86;
  const edge = side * 0.044;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: side, height: side, borderRadius: side * 0.23, padding: edge, backgroundColor: '#FFFFFF' }}>
        <Image source={{ uri }} autoplay={!still} contentFit="cover" transition={120} style={{ flex: 1, borderRadius: side * 0.19 }} />
      </View>
    </View>
  );
}
