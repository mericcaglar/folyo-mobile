import { router } from 'expo-router';

import { CAN_BUY } from '@/features/plus/store';
import { useStrings } from '@/shared/i18n';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';

export function LimitSheet() {
  const t = useStrings();
  return (
    <SheetBody>
      <Title size={26}>{t.limitTitle}</Title>
      <Body style={{ marginBottom: 10 }}>{t.limitBody}</Body>
      {CAN_BUY && <Button label={t.unlimitedPlus} onPress={() => router.replace('/plus')} />}
      <Button tone={CAN_BUY ? 'plain' : 'primary'} label={t.limitExisting} onPress={() => router.back()} />
    </SheetBody>
  );
}
