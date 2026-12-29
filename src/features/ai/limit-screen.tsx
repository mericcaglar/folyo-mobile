import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { HAS_REWARDED } from '@/features/ads/start';
import { CAN_BUY } from '@/features/plus/store';
import { useBuy } from '@/features/plus/use-buy';
import { useAiPacks } from '@/features/plus/use-plus';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Floating } from '@/shared/ui/living';
import { Body, Button, IconButton, text, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toastDone } from '@/shared/ui/toast';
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
        <Floating><Character id="robot" face="hasta" size={220} /></Floating>
        <Title size={28} style={{ textAlign: 'center', marginTop: 8 }}>{subscription ? t.aiUsedAll(subscription.limit) : t.aiFreeUsed}</Title>
        <Body style={{ textAlign: 'center', marginTop: 10 }}>{subscription && date ? t.aiRenews(date, subscription.limit) : t.aiFreeUsedBody}</Body>
      </View>
      {subscription && aiPacks && (
        <View style={[styles.offer, continuous]}>
          <View style={{ width: 78, height: 68 }}>
            <View style={{ transform: [{ rotate: '-7deg' }] }}><FoilBag width={46} color="#7FA832" title=""><Character id="avokado" face="kizgin" size={34} /></FoilBag></View>
            <View style={{ position: 'absolute', left: 30, top: 2, transform: [{ rotate: '7deg' }] }}><FoilBag width={46} color="#4DB02C" title=""><Character id="uzayli" face="dil" size={34} /></FoilBag></View>
          </View>
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.3} style={text.strong}>{t.fiveAiPacks}</Text>
            <Text maxFontSizeMultiplier={1.3} style={text.small}>{t.fiveAiPacksBody}</Text>
          </View>
          <Text maxFontSizeMultiplier={1.3} style={text.strong}>{aiPacks.product.priceString}</Text>
        </View>
      )}
      {subscription ? aiPacks && (
        <Button
          label={t.buyAiPacks(aiPacks.product.priceString)} disabled={busy} style={{ marginBottom: 8 }}
          onPress={async () => {
            if (!(await buy(aiPacks))) return;
            toastDone(t.aiPacksAdded);
            router.back();
          }}
        />
      ) : CAN_BUY && <Button tone="foil" label={t.moreWithPlus} style={{ marginBottom: 8 }} onPress={() => router.replace('/plus')} />}
      {canWatch && <Button tone={CAN_BUY ? 'secondary' : 'primary'} icon="play" label={t.adForStickerShort} style={{ marginBottom: 8 }} onPress={() => router.push('/ai/reward')} />}
      <Button tone={aiPacks || canWatch || (CAN_BUY && !subscription) ? 'plain' : 'primary'} label={t.aiMyself} onPress={() => router.dismissTo('/create')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  offer: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 26, backgroundColor: colors.surface, padding: 14, paddingRight: 18, marginBottom: 24 },
});
