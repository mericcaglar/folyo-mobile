import { router } from 'expo-router';
import { Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useQuota } from '@/features/ai/api';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Body, Button, IconButton, text, TopBar } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';
import { Screen } from '@/shared/ui/screen';
import { toastDone } from '@/shared/ui/toast';
import { aiPacksOf } from './plans';
import { PlusCard } from './plus-card';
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
      <ScrollView showsVerticalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ gap: 14, paddingVertical: 14, paddingHorizontal: gutter }}>
        <View style={{ marginHorizontal: -gutter }}><PlusCard plan={active ? (plan ? t.planNames[plan] : t.plusActive) : t.plusInactive} state={active ? (state() ?? null) : null} /></View>
        {quota && <Text accessibilityRole="header" style={styles.heading}>{t.thisPeriod}</Text>}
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
                onPress={async () => { if (!busy && (await buy(aiPacks))) toastDone(t.aiPacksAdded); }}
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
  heading: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 10, marginBottom: -4 },
  usage: { borderRadius: 24, backgroundColor: colors.surface, padding: 18, gap: 11 },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.surface3, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.text },
});
