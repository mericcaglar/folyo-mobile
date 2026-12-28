import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useQuota } from '@/features/ai/api';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, fonts, hologram } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Body, Button, IconButton, text, TopBar } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { aiPacksOf } from './plans';
import { planOf, usePaid } from './store';
import { useSubscription } from './subscription';
import { useBuy } from './use-buy';
import { useAiPacks, useIsPlus, usePlans } from './use-plus';

const STORE_PAGE = Platform.select({
  ios: 'https://apps.apple.com/account/subscriptions', default: 'https://play.google.com/store/account/subscriptions',
});

export function ManagePlusScreen() {
  const t = useStrings();
  const language = useLanguage();
  const active = useIsPlus();
  const { data: subscription } = useSubscription();
  const quota = useQuota().data?.subscription;
  const { data: plans } = usePlans();
  const { data: aiPacks } = useAiPacks();
  const manageUrl = usePaid((s) => s.paid?.manageUrl);
  const { busy, buy } = useBuy();
  const plan = planOf(subscription?.plan);
  const price = plans?.find((p) => p.id === plan)?.price;
  const store = Platform.OS === 'ios' ? 'App Store' : 'Google Play';
  const end = subscription?.periodEnd && new Date(subscription.periodEnd).toLocaleDateString(language, { day: 'numeric', month: 'long' });

  function state() {
    if (subscription?.billingIssue) return t.billingStuck;
    if (!end) return null;
    if (subscription?.isTrial) return t.trialEnds(end);
    return subscription?.willRenew ? t.renewsOn(end) : t.endsOn(end);
  }

  return (
    <Screen>
      <TopBar left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} title={t.mySubscription} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingVertical: 14 }}>
        <LinearGradient colors={hologram} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, continuous]}>
          <Text maxFontSizeMultiplier={1.1} style={styles.word}>folyo+</Text>
          <View style={{ paddingRight: 130 }}>
            <Text maxFontSizeMultiplier={1.3} style={styles.plan}>{active ? (plan ? t.planNames[plan] : t.plusActive) : t.plusInactive}</Text>
            {active && state() && <Text maxFontSizeMultiplier={1.3} style={styles.state}>{state()}</Text>}
          </View>
          <Character id="panda" face="havali" size={168} style={styles.panda} />
        </LinearGradient>
        {quota && (
          <View style={[styles.usage, continuous]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={text.strong}>{t.aiPackUsage}</Text>
              <Text style={[text.strong, { fontVariant: ['tabular-nums'] }]}>{quota.used} / {quota.limit}</Text>
            </View>
            <View style={styles.track}><View style={[styles.fill, { width: `${Math.min(100, (quota.used / quota.limit) * 100)}%` }]} /></View>
            {subscription?.isTrial && plan && plan !== 'weekly' && <Text style={text.small}>{t.afterTrial(aiPacksOf(plan, false))}</Text>}
          </View>
        )}
        {active ? (
          <Rows>
            {plan && plans && plans.length > 1 && <Row icon="card" title={t.changePlan} detail={price ? `${t.planNames[plan]}, ${price}` : t.planNames[plan]} onPress={() => router.push('/plus/change')} />}
            {aiPacks && (
              <Row
                icon="star" title={t.moreAiPacks} detail={aiPacks.product.priceString}
                onPress={async () => { if (!busy && (await buy(aiPacks))) toast(t.aiPacksAdded); }}
              />
            )}
          </Rows>
        ) : <Button label={t.seePlus} onPress={() => router.replace('/plus')} />}
      </ScrollView>
      {active && (
        <>
          <Button tone="secondary" label={t.manageInStore(store)} onPress={() => Linking.openURL(manageUrl ?? STORE_PAGE)} />
          <Body style={{ fontSize: 14, textAlign: 'center', marginTop: 9 }}>{t.cancelNote}</Body>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 212, borderRadius: 32, padding: 22, justifyContent: 'space-between', overflow: 'hidden' },
  word: { color: colors.background, fontFamily: fonts.display, fontSize: 34, letterSpacing: -2.4 },
  plan: { color: colors.background, fontSize: 17, fontWeight: '700' },
  state: { color: colors.background, fontSize: 14, fontWeight: '600' },
  panda: { position: 'absolute', right: -12, bottom: -30, transform: [{ rotate: '6deg' }] },
  usage: { borderRadius: 24, backgroundColor: colors.surface, padding: 18, gap: 11 },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.surface3, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.text },
});
