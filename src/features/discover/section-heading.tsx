import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/shared/theme';
import { Icon } from '@/shared/ui/icon';
import { Touch } from '@/shared/ui/touch';

/** Rafın başlığı; oku varsa hepsine götürür. */
export function SectionHeading({ children, onMore }: { children: string; onMore?: () => void }) {
  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={styles.title}>{children}</Text>
      {onMore && <Touch accessibilityLabel={children} onPress={onMore} style={styles.more}><Icon name="next" size={19} weight={2.6} /></Touch>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44, marginTop: 34, marginBottom: 14 },
  title: { flex: 1, fontFamily: fonts.heading, color: colors.text, fontSize: 22, lineHeight: 28, letterSpacing: -1.3 },
  more: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
