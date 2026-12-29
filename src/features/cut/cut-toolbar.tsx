import { StyleSheet, Text, View } from 'react-native';

import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Icon, type IconName } from '@/shared/ui/icon';
import { Slider } from '@/shared/ui/slider';
import { Touch } from '@/shared/ui/touch';
import type { Tool } from './use-cut';

const TOOLS: { id: Tool; icon: IconName }[] = [
  { id: 'auto', icon: 'auto' }, { id: 'lasso', icon: 'lasso' }, { id: 'erase', icon: 'eraser' }, { id: 'restore', icon: 'brush' },
];

export function CutToolbar({ value, hasCut, disabled, onChange }: {
  value: Tool; hasCut: boolean; disabled: boolean; onChange: (tool: Tool) => void;
}) {
  const t = useStrings();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {TOOLS.map(({ id, icon }) => {
        const selected = id === value;
        const off = disabled || (!hasCut && (id === 'erase' || id === 'restore'));
        return (
          <Touch
            key={id}
            feedback="select"
            disabled={off}
            accessibilityState={{ selected, disabled: off }}
            onPress={() => onChange(id)}
            style={[styles.tool, continuous, { backgroundColor: selected ? colors.selected : colors.surface2, opacity: off ? 0.4 : 1 }]}>
            <Icon name={icon} />
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.toolText}>{t.cutTools[id]}</Text>
          </Touch>
        );
      })}
    </View>
  );
}

/** Yalnız kesileni gösterir; çevresindeki soluk fotoğraf gizlenir. */
export function PreviewToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const t = useStrings();
  return (
    <Touch accessibilityState={{ selected: on }} onPress={() => onChange(!on)} style={[styles.preview, { backgroundColor: on ? colors.text : 'rgba(15,15,17,0.72)' }]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.previewText, { color: on ? colors.background : colors.text }]}>{t.preview}</Text>
    </Touch>
  );
}

export function BrushSize({ value, onChange }: { value: number; onChange: (size: number) => void }) {
  const t = useStrings();
  return (
    <View style={styles.brush}>
      <View style={styles.sample}>
        <View style={{ width: value / 2, height: value / 2, borderRadius: value, backgroundColor: colors.text }} />
      </View>
      <Slider label={t.brushSize} min={12} max={80} value={value} onChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  tool: { flex: 1, height: 66, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4 },
  toolText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  preview: { position: 'absolute', right: 12, bottom: 12, minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center' },
  previewText: { fontSize: 14, fontWeight: '700' },
  brush: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sample: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
