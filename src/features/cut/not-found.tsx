import { StyleSheet, View } from 'react-native';

import { useStrings } from '@/shared/i18n';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Floating } from '@/shared/ui/living';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';

/** Otomatik kesim fotoğrafta kimseyi bulamayınca. */
export function NotFound({ busy, onBack, onPick, onDraw, onKeep }: {
  busy: boolean; onBack: () => void; onPick: () => void; onDraw: () => void; onKeep: () => void;
}) {
  const t = useStrings();
  return (
    <Screen>
      <Glow color="#3E8BFF" opacity={0.36} y="32%" />
      <TopBar left={<IconButton name="back" label={t.back} disabled={busy} onPress={onBack} />} />
      <View style={styles.body}>
        <Floating><Character id="penguen" face="saskin" size={250} /></Floating>
        <Title size={28} style={{ textAlign: 'center' }}>{t.notFoundTitle}</Title>
        <Body style={{ textAlign: 'center', marginTop: 10 }}>{t.notFoundBody}</Body>
      </View>
      <View style={{ gap: 9 }}>
        <Button icon="photo" label={t.otherPhoto} disabled={busy} onPress={onPick} />
        <Button tone="secondary" label={t.drawMyself} disabled={busy} onPress={onDraw} />
        <Button tone="plain" label={t.keepAsIs} disabled={busy} onPress={onKeep} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ body: { flex: 1, alignItems: 'center', justifyContent: 'center' } });
