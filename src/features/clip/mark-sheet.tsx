import { router } from 'expo-router';
import { useState } from 'react';

import { grantWatermark } from '@/features/characters/access';
import { CAN_BUY } from '@/features/plus/store';
import { errorCode } from '@/shared/api/errors';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { grantMarkPass } from './mark-pass';

export function MarkSheet() {
  const t = useStrings();
  const [busy, setBusy] = useState(false);
  async function once() {
    setBusy(true);
    try {
      await grantWatermark();
      grantMarkPass();
      haptic.success();
      router.back();
    } catch (error) {
      toast(errorCode(error) === 'daily_limit' ? t.unlockLimit : t.actionFailed);
      setBusy(false);
    }
  }
  return (
    <SheetBody>
      <Title size={26}>{t.markTitle}</Title>
      <Body style={{ marginBottom: 10 }}>{t.markBody}</Body>
      <Button icon="play" label={t.markOnce} disabled={busy} onPress={once} />
      {CAN_BUY && <Button tone="secondary" label={t.alwaysWithPlus} disabled={busy} onPress={() => router.replace('/plus')} />}
      <Button tone="plain" label={t.cancel} onPress={() => router.back()} />
    </SheetBody>
  );
}
