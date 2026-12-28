import { Children, Fragment, type ReactNode } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { colors, continuous } from '@/shared/theme';
import type { CharacterId, FaceId } from '@/shared/characters';
import { Character } from './character';
import { Icon, type IconName } from './icon';
import { Touch } from './touch';

/** Ayarlar biçimindeki yuvarlak satır kümesi. */
export function Rows({ title, children, sheet }: { title?: string; children: ReactNode; /** Alttan açılan sayfada zemin bir ton açılır. */ sheet?: boolean }) {
  const items = Children.toArray(children);
  return (
    <View>
      {title && <Text style={styles.heading}>{title}</Text>}
      <View style={[styles.group, continuous, sheet && { backgroundColor: '#29292E' }]}>
        {items.map((item, i) => (
          <Fragment key={i}>
            {i > 0 && <View style={styles.line} />}
            {item}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

type RowProps = {
  icon?: IconName; character?: { id: CharacterId; face: FaceId }; selected?: boolean;
  title: string; detail?: string; danger?: boolean; warning?: boolean; right?: ReactNode; onPress?: () => void };

export function Row({ icon, character, selected, title, detail, danger, warning, right, onPress }: RowProps) {
  const body = (
    <>
      {icon && <View style={[styles.icon, continuous]}><Icon name={icon} size={18} color={danger ? colors.dangerText : colors.text} /></View>}
      {character && <Character id={character.id} face={character.face} size={34} />}
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, danger && { color: colors.dangerText }]}>{title}</Text>
        {detail && <Text style={[styles.detail, warning && { color: '#FFD23F' }]}>{detail}</Text>}
      </View>
      {right !== undefined ? right : (onPress && <Icon name="next" size={16} color="#7C7C85" />)}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return <Touch accessibilityLabel={detail ? `${title}, ${detail}` : title} accessibilityState={selected === undefined ? undefined : { selected }} onPress={onPress} style={styles.row}>{body}</Touch>;
}

/** Satırın her yeri anahtarı çevirir; yalnız küçük anahtarı tutturmak gerekmez. */
export function SwitchRow({ value, onChange, icon, title, detail }: Omit<RowProps, 'right' | 'onPress' | 'danger' | 'warning'> & { value: boolean; onChange: (on: boolean) => void }) {
  return (
    <Touch
      feedback="toggle" accessibilityRole="switch" accessibilityState={{ checked: value }}
      accessibilityLabel={detail ? `${title}, ${detail}` : title} onPress={() => onChange(!value)}>
      <Row
        icon={icon} title={title} detail={detail}
        right={<View pointerEvents="none"><Switch value={value} trackColor={{ true: colors.success }} /></View>}
      />
    </Touch>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.textSecondary, fontSize: 14, fontWeight: '600', marginLeft: 16, marginBottom: 8 },
  group: { borderRadius: 22, backgroundColor: colors.surface, overflow: 'hidden' },
  line: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.1)', marginLeft: 16 },
  row: { minHeight: 56, paddingVertical: 8, paddingLeft: 16, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  detail: { color: colors.textSecondary, fontSize: 13, marginTop: 1 },
});
