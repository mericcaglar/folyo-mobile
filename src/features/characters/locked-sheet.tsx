import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CAN_BUY } from '@/features/plus/store';
import { errorCode } from '@/shared/api/errors';
import type { CharacterId } from '@/shared/characters';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { Character } from '@/shared/ui/character';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { unlockCharacters } from './access';

export function LockedSheet() {
  const t = useStrings();
  const { id } = useLocalSearchParams<{ id: CharacterId }>();
  const [busy, setBusy] = useState(false);

  async function unlock() {
    if (busy) return;
    setBusy(true);
    try {
      await unlockCharacters();
      haptic.success();
      router.replace({ pathname: '/characters/[id]', params: { id } });
      toast(t.unlockedForDay);
    } catch (error) {
      toast(errorCode(error) === 'daily_limit' ? t.unlockLimit : t.actionFailed);
      setBusy(false);
    }
  }

  return (
    <SheetBody>
      <View style={styles.row}>
        <Character id={id} face="asik" size={104} style={{ transform: [{ rotate: '-10deg' }], marginRight: -18 }} />
        <Character id={id} face="kahkaha" size={176} style={{ zIndex: 1 }} />
        <Character id={id} face="havali" size={104} style={{ transform: [{ rotate: '10deg' }], marginLeft: -18 }} />
      </View>
      <Title size={28} style={{ textAlign: 'center' }}>{t.characterNames[id]}</Title>
      <Body style={{ textAlign: 'center', marginBottom: 10 }}>{t.lockedBody}</Body>
      <Button icon="play" label={t.unlockDay} disabled={busy} onPress={unlock} />
      {CAN_BUY && <Button tone="secondary" label={t.allWithPlus} disabled={busy} onPress={() => router.replace('/plus')} />}
      <Button tone="plain" label={t.notNow} onPress={() => router.back()} />
    </SheetBody>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' } });
