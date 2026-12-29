import { Image, type ImageProps } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Waiting } from './waiting';

/** Bir kez görünen resim bellektedir; yeniden çizilirken yükleniyor hali gösterilmez. */
const seen = new Set<string>();

/** Sticker resmi. Videodan gelen karedir; kesilmiş gibi dursun diye beyaz çerçeve alır. */
export function StickerArt({ uri, framed, size, still, first }: {
  uri: string; framed?: boolean; size: number;
  /** Hareketliyse ilk karede durur. */
  still?: boolean;
  /** Ekranın en önündeki; ötekilerden önce iner. */
  first?: boolean;
}) {
  const [settled, setSettled] = useState<{ uri: string; failed: boolean } | null>(() => (seen.has(uri) ? { uri, failed: false } : null));
  const done = settled?.uri === uri;
  const shown = done && !settled.failed;
  const image = {
    priority: first ? 'high' : 'normal',
    source: { uri }, autoplay: !still, cachePolicy: 'memory-disk', // Çerçeveli olan belirerek gelmez; o arada çerçevenin beyazı görünürdü.
    transition: framed ? 0 : { duration: 120, skipOnCacheHit: 'memory' },
    onDisplay: () => {
      seen.add(uri);
      setSettled({ uri, failed: false });
    },
    onError: () => setSettled({ uri, failed: true }),
  } satisfies ImageProps;
  const side = size * 0.86;
  const edge = side * 0.044;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {!shown && <Waiting still={done} style={{ position: 'absolute', width: size * 0.7, height: size * 0.7, borderRadius: size * 0.2 }} />}
      {framed ? (
        // Çerçeve resimle birlikte gelir; tek başına boş beyaz bir kutu olurdu.
        <View style={{ width: side, height: side, borderRadius: side * 0.23, padding: edge, backgroundColor: shown ? '#FFFFFF' : 'transparent' }}>
          <Image {...image} contentFit="cover" style={{ flex: 1, borderRadius: side * 0.19 }} />
        </View>
      ) : <Image {...image} contentFit="contain" style={StyleSheet.absoluteFill} />}
    </View>
  );
}
