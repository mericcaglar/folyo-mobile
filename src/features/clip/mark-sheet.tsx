import { router } from 'expo-router';

import { useEarn } from '@/features/ads/use-earn';
import { CAN_BUY } from '@/features/plus/store';
import { useStrings } from '@/shared/i18n';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { grantMarkPass } from './mark-pass';

export function MarkSheet() {
  const t = useStrings();
  const { busy, start } = useEarn('watermark');
  async function once() {
    if (!(await start())) return;
    grantMarkPass();
    router.back();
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
