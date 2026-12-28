import { router } from 'expo-router';

import { useStrings } from '@/shared/i18n';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';

export function LimitSheet() {
  const t = useStrings();
  return (
    <SheetBody>
      <Title size={26}>{t.limitTitle}</Title>
      <Body style={{ marginBottom: 10 }}>{t.limitBody}</Body>
      <Button label={t.limitExisting} onPress={() => router.back()} />
    </SheetBody>
  );
}
