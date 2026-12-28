import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useEarn } from '@/features/ads/use-earn';
import { CAN_BUY } from '@/features/plus/store';
import type { CharacterId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { Character } from '@/shared/ui/character';
import { Floating } from '@/shared/ui/living';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';

export function LockedSheet() {
  const t = useStrings();
  const { id } = useLocalSearchParams<{ id: CharacterId }>();
  const { busy, start } = useEarn('character_unlock');

  async function unlock() {
    if (!(await start())) return;
    router.replace({ pathname: '/characters/[id]', params: { id } });
    toast(t.unlockedForDay);
  }

  return (
    <SheetBody>
      <View style={styles.row}>
        <Character id={id} face="asik" size={104} style={{ transform: [{ rotate: '-10deg' }], marginRight: -18 }} />
        <Floating style={{ zIndex: 1 }}><Character id={id} face="kahkaha" size={176} /></Floating>
        <Character id={id} face="havali" size={104} style={{ transform: [{ rotate: '10deg' }], marginLeft: -18 }} />
      </View>
      <Title size={28} style={{ textAlign: 'center' }}>{t.characterNames[id]}</Title>
      <Body style={{ textAlign: 'center', marginBottom: 10 }}>{t.lockedBody}</Body>
      <Button icon="play" label={t.unlockDay} disabled={busy} onPress={unlock} />
      {CAN_BUY && <Button tone="foil" label={t.allWithPlus} disabled={busy} onPress={() => router.replace('/plus')} />}
      <Button tone="plain" label={t.notNow} onPress={() => router.back()} />
    </SheetBody>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' } });
