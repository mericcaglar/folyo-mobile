import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { problemText } from '@/shared/api/problem';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Empty } from '@/shared/ui/empty';
import { Icon } from '@/shared/ui/icon';
import { Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Rows, SwitchRow } from '@/shared/ui/rows';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { report, type ReportReason } from './api';

const REASONS: ReportReason[] = ['insult', 'nudity_violence', 'my_photo_or_video', 'stolen_art', 'spam'];
const TITLE = { pack: 'reportPack', user: 'reportPerson', ai: 'reportDrawing' } as const;

export function ReportScreen() {
  const t = useStrings();
  const { type, id, username } = useLocalSearchParams<{ type: 'pack' | 'user' | 'ai'; id: string; username: string }>();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [block, setBlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit() {
    if (!reason || busy) return;
    setBusy(true);
    try {
      await report({ targetType: type, targetId: id, reason, blockOwner: block });
      setSent(true);
    } catch (error) {
      toast(problemText(error, t));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <Screen>
        <Empty character="kopek" face="havali" size={250} titleSize={32} title={t.reportThanks} body={type === 'pack' ? t.reportThanksPack : t.reportThanksBody} style={{ flex: 1 }} />
        <Button label={t.backToDiscover} onPress={() => router.dismissTo('/')} />
      </Screen>
    );
  }
  return (
    <Screen>
      <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Title size={30} style={{ flex: 1 }}>{t[TITLE[type]]}</Title>
        <Character id="civciv" face="kizgin" size={110} />
      </View>
      <View accessibilityRole="radiogroup" style={{ gap: 8, marginTop: 14, marginBottom: 14 }}>
        {REASONS.map((item) => {
          const on = item === reason;
          return (
            <Touch
              key={item} feedback="select" accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t.reportReasons[item]}
              onPress={() => setReason(item)} style={[styles.reason, continuous, on && { backgroundColor: colors.selected }]}>
              <Text style={styles.reasonText}>{t.reportReasons[item]}</Text>
              {on && <Icon name="check" size={22} weight={3} />}
            </Touch>
          );
        })}
      </View>
      {username ? <Rows><SwitchRow title={t.blockPerson(username)} detail={t.blockDetail} value={block} onChange={setBlock} /></Rows> : null}
      <View style={{ flex: 1 }} />
      <Button label={t.send} disabled={!reason || busy} onPress={submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  reason: { minHeight: 58, paddingHorizontal: 18, borderRadius: 22, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reasonText: { color: colors.text, fontSize: 16, fontWeight: '700' },
});
