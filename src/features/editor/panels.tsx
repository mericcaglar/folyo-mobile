import { FlatList, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useCharacterAccess } from '@/features/characters/access';
import { CHARACTERS, type CharacterId, FACE_IDS } from '@/shared/characters';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Icon, type IconName } from '@/shared/ui/icon';
import { Segments } from '@/shared/ui/primitives';
import { Touch } from '@/shared/ui/touch';
import { type CharacterLayer, type EdgeId, type Layer, MAX_TEXT, type PhotoLayer, TEXT_COLORS, type TextLayer } from './layers';
import type { Editor } from './use-editor';

type Patch = (next: Parameters<Editor['patch']>[1]) => void;

export function ToolButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Touch onPress={onPress} style={[styles.tool, continuous]}>
      <Icon name={icon} />
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.toolText}>{label}</Text>
    </Touch>
  );
}

function Chip({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Touch onPress={onPress} style={styles.chip}>
      <Icon name={icon} size={18} />
      <Text maxFontSizeMultiplier={1.3} style={styles.chipText}>{label}</Text>
    </Touch>
  );
}

/** Yan yana seçenek düğmeleri; seçili olan beyaz. */
function Choices({ options, value, onChange }: { options: readonly string[]; value: number; onChange: (index: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 7 }}>
      {options.map((option, i) => {
        const on = i === value;
        return (
          <Touch
            key={option} feedback="select" accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onChange(i)}
            style={[styles.choice, on && { backgroundColor: colors.text }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[styles.chipText, on && { color: colors.background }]}>{option}</Text>
          </Touch>
        );
      })}
    </View>
  );
}

function PhotoPanel({ layer, onChange }: { layer: PhotoLayer; onChange: Patch }) {
  const t = useStrings();
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>{t.edge}</Text>
      <Segments options={t.edges} value={layer.edge} onChange={(i) => onChange({ edge: i as EdgeId })} />
    </View>
  );
}

function CharacterPanel({ layer, onChange }: { layer: CharacterLayer; onChange: Patch }) {
  const t = useStrings();
  return (
    <View style={styles.faces}>
      {FACE_IDS.map((face) => (
        <Touch
          key={face}
          feedback="select"
          accessibilityLabel={t.faceNames[face]}
          accessibilityState={{ selected: face === layer.face }}
          onPress={() => onChange({ face })}
          style={[styles.face, continuous, face === layer.face && { backgroundColor: colors.selected }]}>
          <Character id={layer.character} face={face} size={46} />
        </Touch>
      ))}
    </View>
  );
}

function TextPanel({ layer, onChange }: { layer: TextLayer; onChange: Patch }) {
  const t = useStrings();
  const language = useLanguage();
  return (
    <View style={{ gap: 10 }}>
      <TextInput
        accessibilityLabel={t.textField}
        value={layer.text}
        maxLength={MAX_TEXT}
        autoCorrect={false}
        autoCapitalize="characters"
        returnKeyType="done"
        placeholder={t.newText}
        placeholderTextColor={colors.placeholder}
        onChangeText={(value) => onChange({ text: value.toLocaleUpperCase(language) })}
        style={[styles.input, continuous]}
      />
      <View style={styles.swatches}>
        {TEXT_COLORS.map((color, i) => (
          <Touch
            key={color}
            feedback="select"
            accessibilityLabel={t.textColors[i]}
            accessibilityState={{ selected: color === layer.color }}
            onPress={() => onChange({ color })}
            style={[styles.swatch, { borderColor: color === layer.color ? colors.text : 'transparent' }]}>
            <View style={[styles.swatchFill, { backgroundColor: color }]} />
          </Touch>
        ))}
      </View>
      <Choices options={t.textFonts} value={layer.font} onChange={(i) => onChange({ font: i as TextLayer['font'] })} />
      <Choices options={t.textStyles} value={layer.style} onChange={(i) => onChange({ style: i as TextLayer['style'] })} />
    </View>
  );
}

export function LayerPanel({ layer, editor }: { layer: Layer; editor: Editor }) {
  const t = useStrings();
  const onChange: Patch = (next) => editor.patch(layer.id, next);
  return (
    <View style={{ gap: 12 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.wide} contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}>
        <Chip icon="trash" label={t.remove} onPress={() => editor.remove(layer.id)} />
        <Chip icon="duplicate" label={t.duplicate} onPress={() => editor.duplicate(layer)} />
        <Chip icon="forward" label={t.forward} onPress={() => editor.toFront(layer.id)} />
        <Chip icon="mirror" label={t.mirror} onPress={() => onChange({ flipped: !layer.flipped })} />
      </ScrollView>
      {layer.type === 'photo' && <PhotoPanel layer={layer} onChange={onChange} />}
      {layer.type === 'character' && <CharacterPanel layer={layer} onChange={onChange} />}
      {layer.type === 'text' && <TextPanel layer={layer} onChange={onChange} />}
    </View>
  );
}

export function CharacterPicker({ onPick }: { onPick: (id: CharacterId) => void }) {
  const t = useStrings();
  const { isLocked } = useCharacterAccess();
  return (
    <FlatList
      horizontal
      // Süslerken satış yapılmaz; kilitliler burada hiç görünmez.
      data={CHARACTERS.filter((c) => !isLocked(c.id))}
      keyExtractor={(c) => c.id}
      initialNumToRender={6}
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -gutter, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}
      renderItem={({ item }) => (
        <Touch accessibilityLabel={t.characterNames[item.id]} onPress={() => onPick(item.id)} style={[styles.pick, continuous]}>
          <Character id={item.id} face="gulen" size={68} />
        </Touch>
      )}
    />
  );
}

const styles = StyleSheet.create({
  wide: { marginHorizontal: -gutter, flexGrow: 0 },
  chip: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, backgroundColor: colors.surface2, flexDirection: 'row', alignItems: 'center', gap: 8 },
  chipText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  choice: { flex: 1, minHeight: 44, borderRadius: 22, paddingHorizontal: 8, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  tool: { flex: 1, minHeight: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4 },
  toolText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  label: { color: colors.textSecondary, fontSize: 14, fontWeight: '600' },
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  face: { flexBasis: '15%', flexGrow: 1, height: 56, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 50, borderRadius: 18, backgroundColor: colors.surface2, color: colors.text, fontSize: 18, fontWeight: '700', paddingHorizontal: 16 },
  swatches: { flexDirection: 'row', justifyContent: 'space-between' },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  swatchFill: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.surface3 },
  pick: { width: 80, height: 80, borderRadius: 22, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
