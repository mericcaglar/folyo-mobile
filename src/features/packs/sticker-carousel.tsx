import { Image } from 'expo-image';
import { useWindowDimensions, View } from 'react-native';

import { gutter } from '@/shared/theme';
import { Carousel } from '@/shared/ui/carousel';

const SIZE = 250;
export type Shown = { id: string; uri: string; label?: string };

/** Paketin sticker'ları yan yana; ortadaki seçilidir. */
export function StickerCarousel({ items, current, onChange }: { items: Shown[]; current: string; onChange: (id: string) => void }) {
  const { width } = useWindowDimensions();
  return (
    <View style={{ height: 270, marginHorizontal: -gutter, justifyContent: 'center' }}>
      <Carousel
        items={items} keyOf={(item) => item.id} index={items.findIndex((s) => s.id === current)} step={SIZE + 14} width={width}
        onChange={(i) => onChange(items[i].id)}
        render={(item) => <Image source={{ uri: item.uri }} accessibilityLabel={item.label} cachePolicy="memory-disk" contentFit="contain" transition={{ duration: 120, skipOnCacheHit: 'memory' }} style={{ width: SIZE, height: SIZE }} />}
      />
    </View>
  );
}
