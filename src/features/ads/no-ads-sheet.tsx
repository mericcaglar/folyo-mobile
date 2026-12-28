import { router, useLocalSearchParams } from 'expo-router';

import { CAN_BUY } from '@/features/plus/store';
import { useStrings } from '@/shared/i18n';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { hideAd } from './feed-ad';

export function NoAdsSheet() {
  const t = useStrings();
  const slot = Number(useLocalSearchParams<{ slot: string }>().slot);
  return (
    <SheetBody>
      <Title size={26}>{t.noAdsTitle}</Title>
      <Body style={{ marginBottom: 10 }}>{t.noAdsBody}</Body>
      {CAN_BUY && <Button label={t.noAdsPlus} onPress={() => router.replace('/plus')} />}
      <Button
        tone="secondary" label={t.hideAd}
        onPress={() => {
          hideAd(slot);
          router.back();
        }}
      />
      <Button tone="plain" label={t.reportAd} onPress={() => router.replace('/settings/help')} />
    </SheetBody>
  );
}
