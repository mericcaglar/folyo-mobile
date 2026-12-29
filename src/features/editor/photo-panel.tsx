import { Canvas, FilterMode, Group, MipmapMode } from '@shopify/react-native-skia';
import { StyleSheet, Text, View } from 'react-native';

import { useDraft } from '@/features/draft/store';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Icon } from '@/shared/ui/icon';
import { Touch } from '@/shared/ui/touch';
import { EdgedPhoto } from './art';
import type { Images } from './assets';
import { EDGE_COLORS, type EdgeId, type PhotoLayer } from './layers';

const ART = 52;
/** Kenar çizgisi kutudan taşmasın. */
const BOX = ART + 8;
const SMOOTH = { filter: FilterMode.Linear, mipmap: MipmapMode.Linear };

/** Kenar seçenekleri kişinin kendi fotoğrafında görünür. */
export function PhotoPanel({ layer, images, onEdge, onRecut }: {
  layer: PhotoLayer; images: Images; onEdge: (edge: EdgeId) => void; onRecut: (layer: PhotoLayer) => void;
}) {
  const t = useStrings();
  const image = images.get(layer.uri);
  const k = ART / Math.max(layer.width, layer.height);
  // Hareketli videoda tek kare yeniden kesilemez; öbür kareler eskisi gibi kalırdı.
  const moving = useDraft((s) => s.motion?.frames[0] === layer.uri);
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.heading}>{t.edge}</Text>
      <View style={styles.row}>
        {EDGE_COLORS.map((color, i) => (
          <Touch
            key={i} feedback="select" accessibilityRole="radio" accessibilityLabel={t.edges[i]} accessibilityState={{ checked: i === layer.edge }}
            onPress={() => onEdge(i as EdgeId)} style={[styles.option, continuous, i === layer.edge && { borderColor: colors.text }]}>
            <View pointerEvents="none">
              <Canvas style={{ width: BOX, height: BOX }}>
                {image && (
                  <Group transform={[{ translateX: BOX / 2 }, { translateY: BOX / 2 }, { scaleX: layer.flipped ? -1 : 1 }]}>
                    <EdgedPhoto image={image} width={layer.width * k} height={layer.height * k} edge={color} outline={2} sampling={SMOOTH} />
                  </Group>
                )}
              </Canvas>
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={styles.name}>{t.edges[i]}</Text>
          </Touch>
        ))}
      </View>
      {!moving && (
        <Touch onPress={() => onRecut(layer)} style={[styles.recut, continuous]}>
          <Icon name="lasso" size={20} />
          <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.recutText}>{t.recut}</Text>
        </Touch>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontSize: 15, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8 },
  option: { flex: 1, height: 96, borderRadius: 24, borderWidth: 3, borderColor: 'transparent', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 2 },
  name: { color: colors.text, fontSize: 13, fontWeight: '700', paddingHorizontal: 4 },
  recut: { minHeight: 48, borderRadius: 24, paddingHorizontal: 16, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  recutText: { color: colors.text, fontSize: 15, fontWeight: '700', flexShrink: 1 },
});
