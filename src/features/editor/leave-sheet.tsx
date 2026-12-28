import { router } from 'expo-router';

import { startDraft } from '@/features/draft/store';
import { useStrings } from '@/shared/i18n';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';

export function LeaveSheet() {
  const t = useStrings();
  return (
    <SheetBody>
      <Title size={26}>{t.leaveTitle}</Title>
      <Body style={{ marginBottom: 10 }}>{t.leaveBody}</Body>
      <Button label={t.keepEditing} onPress={() => router.back()} />
      <Button
        tone="danger"
        label={t.leaveConfirm}
        onPress={() => {
          startDraft();
          router.dismissTo('/create');
        }}
      />
    </SheetBody>
  );
}
