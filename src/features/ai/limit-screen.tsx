import { router } from 'expo-router';
import { View } from 'react-native';

import { HAS_REWARDED } from '@/features/ads/start';
import { CAN_BUY } from '@/features/plus/store';
import { useBuy } from '@/features/plus/use-buy';
import { useAiPacks } from '@/features/plus/use-plus';
import { useLanguage, useStrings } from '@/shared/i18n';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { useQuota } from './api';

export function AiLimitScreen() {
  const t = useStrings();
  const language = useLanguage();
  const quota = useQuota().data;
  const subscription = quota?.subscription;
  const canWatch = HAS_REWARDED && !subscription && quota?.rewardAvailable === true;
  const { data: aiPacks } = useAiPacks(Boolean(subscription));
  const { busy, buy } = useBuy();
  const date = subscription && new Date(subscription.renewsAt).toLocaleDateString(language, { day: 'numeric', month: 'long' });
  return (
    <Screen>
      <Glow color="#FF6A2B" opacity={0.27} y="30%" />
      <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Character id="avokado" face="hasta" size={220} />
        <Title size={28} style={{ textAlign: 'center', marginTop: 8 }}>{subscription ? t.aiUsedAll(subscription.limit) : t.aiFreeUsed}</Title>
        <Body style={{ textAlign: 'center', marginTop: 10 }}>{subscription && date ? t.aiRenews(date, subscription.limit) : t.aiFreeUsedBody}</Body>
      </View>
      {subscription ? aiPacks && (
        <Button
          label={t.buyAiPacks(aiPacks.product.priceString)} disabled={busy} style={{ marginBottom: 8 }}
          onPress={async () => {
            if (!(await buy(aiPacks))) return;
            toast(t.aiPacksAdded);
            router.back();
          }}
        />
      ) : CAN_BUY && <Button label={t.moreWithPlus} style={{ marginBottom: 8 }} onPress={() => router.replace('/plus')} />}
      {canWatch && <Button tone={CAN_BUY ? 'secondary' : 'primary'} icon="play" label={t.adForStickerShort} style={{ marginBottom: 8 }} onPress={() => router.push('/ai/reward')} />}
      <Button tone={aiPacks || canWatch || (CAN_BUY && !subscription) ? 'plain' : 'primary'} label={t.aiMyself} onPress={() => router.dismissTo('/create')} />
    </Screen>
  );
}
