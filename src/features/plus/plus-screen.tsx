import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { track } from '@/features/analytics/adjust';
import { currentLanguage, useStrings } from '@/shared/i18n';
import { privacyUrl, termsUrl } from '@/shared/links';
import { colors, continuous, gutter, hologram } from '@/shared/theme';
import { Icon, type IconName } from '@/shared/ui/icon';
import { Body, Button, IconButton } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { Touch } from '@/shared/ui/touch';
import { aiPacksOf, type Plan, type PlanId, savings } from './plans';
import { BagWall } from './bag-wall';
import { PlusWord } from './plus-word';
import { REMIND_BEFORE } from './trial-reminder';
import { useBuy } from './use-buy';
import { usePlans } from './use-plus';

function Perk({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <View style={styles.perk}>
      <Icon name={icon} size={20} color={hologram[1]} />
      <Text maxFontSizeMultiplier={1.3} style={styles.perkText}>{children}</Text>
    </View>
  );
}

function PlanCard({ plan, detail, badge, selected, onPress }: { plan: Plan; detail: string; badge?: string; selected: boolean; onPress: () => void }) {
  const t = useStrings();
  return (
    <Touch
      feedback="select" accessibilityRole="radio" accessibilityState={{ checked: selected }} accessibilityLabel={[t.planNames[plan.id], plan.price, detail, badge].filter(Boolean).join(', ')}
      onPress={onPress} style={[styles.plan, continuous, { borderColor: selected ? colors.text : colors.surface3 }]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.planName}>{t.planNames[plan.id]}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={styles.planPrice}>{plan.price}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={styles.planDetail}>{detail}</Text>
      {badge && (
        <LinearGradient colors={hologram} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.badge}>
          <Text maxFontSizeMultiplier={1.1} style={styles.badgeText}>{badge}</Text>
        </LinearGradient>
      )}
    </Touch>
  );
}

function Timeline({ days }: { days: number }) {
  const t = useStrings();
  const steps = [
    [t.today, t.tryAiPacks(aiPacksOf('yearly', true)), colors.text],
    ...(days > REMIND_BEFORE ? [[t.dayNumber(days - REMIND_BEFORE), t.weRemind, '#9A9AA3']] : []),
    [t.dayNumber(days), t.billingStarts, '#5C5C66'],
  ];
  return (
    <View style={{ marginTop: 16 }}>
      <LinearGradient colors={[colors.text, colors.surface3]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.line} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        {steps.map(([title, body, color]) => (
          <View key={title} style={{ flexShrink: 1 }}>
            <View style={[styles.stop, { backgroundColor: color }]} />
            <Text maxFontSizeMultiplier={1.2} style={styles.stopTitle}>{title}</Text>
            <Text maxFontSizeMultiplier={1.2} style={styles.stopBody}>{body}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function PlusScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { data: plans, isError, refetch, isFetching } = usePlans();
  const { busy, buy, restore } = useBuy();
  useEffect(() => track('paywall_view'), []);
  const [choice, setChoice] = useState<PlanId>('yearly');
  const plan = plans?.find((p) => p.id === choice) ?? plans?.[0];
  const monthly = plans?.find((p) => p.id === 'monthly');
  const store = Platform.OS === 'ios' ? 'App Store' : 'Google Play';

  const welcome = (bought: PlanId | null, trial: number) =>
    router.replace({ pathname: '/plus/welcome', params: { ...(bought && { plan: bought }), trial: String(trial) } });

  function badge(p: Plan) {
    const percent = p.id === 'yearly' && monthly ? savings(p, monthly) : 0;
    return percent ? t.cheaper(percent) : undefined;
  }

  return (
    <Screen style={{ paddingTop: 0 }}>
      <BagWall />
      <View style={[styles.top, { top: insets.top + 6 }]}>
        <IconButton name="close" label={t.close} disabled={busy} background="rgba(20,20,22,0.92)" onPress={() => router.back()} />
        <Touch disabled={busy} onPress={async () => { if (await restore()) welcome(null, 0); }} style={[styles.restore, { opacity: busy ? 0.4 : 1 }]}>
          <Text maxFontSizeMultiplier={1.2} style={styles.restoreText}>{t.restore}</Text>
        </Touch>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={styles.content}>
        <PlusWord size={54} />
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.headline}>{t.plusHeadline}</Text>
        <View style={{ marginTop: 10 }}>
          <Perk icon="star">{plan?.id === 'weekly' ? t.perkAiWeekly(aiPacksOf('weekly', false)) : t.perkAi(aiPacksOf('yearly', false))}</Perk>
          <Perk icon="face">{t.perkCharacters}</Perk>
          <Perk icon="play">{t.perkMark}</Perk>
          <Perk icon="check">{t.perkNoAds}</Perk>
        </View>
        {plans && plan ? (
          <>
            <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8, marginTop: 24 }}>
              {plans.map((p) => (
                <PlanCard
                  key={p.id} plan={p} selected={p.id === plan.id} badge={badge(p)} onPress={() => setChoice(p.id)}
                  detail={p.id === 'yearly' && p.perMonth ? t.aMonth(p.perMonth) : t.aiPackCount(aiPacksOf(p.id, false))}
                />
              ))}
            </View>
            {plan.trialDays > 0 && <Timeline days={plan.trialDays} />}
          </>
        ) : (
          <View style={styles.waiting}>
            {isError && !isFetching ? (
              <>
                <Body style={{ textAlign: 'center' }}>{t.storeClosed}</Body>
                <Button tone="secondary" label={t.retry} onPress={() => refetch()} />
              </>
            ) : <ActivityIndicator color={colors.textSecondary} />}
          </View>
        )}
      </ScrollView>
      <View style={[styles.cta, continuous]}>
        <Button
          tone="foil" disabled={!plan || busy} label={plan?.trialDays ? t.tryFree(plan.trialDays) : t.buyPlus}
          onPress={async () => { if (plan && (await buy(plan.pkg))) welcome(plan.id, plan.trialDays); }}
        />
      </View>
      {plan && (
        <Text maxFontSizeMultiplier={1.3} style={styles.terms}>
          {plan.trialDays ? t.termsTrial(plan.trialDays, plan.price, t.per[plan.id]) : t.termsPlain(plan.price, t.per[plan.id])} {t.autoRenews(store)}
        </Text>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: -10 }}>
        <Button tone="plain" color={colors.textSecondary} label={t.terms} onPress={() => Linking.openURL(termsUrl(currentLanguage()))} />
        <Button tone="plain" color={colors.textSecondary} label={t.privacy} onPress={() => Linking.openURL(privacyUrl(currentLanguage()))} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', zIndex: 2, left: gutter, right: gutter, flexDirection: 'row', justifyContent: 'space-between' },
  restore: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: 'rgba(20,20,22,0.92)' },
  restoreText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  content: { flexGrow: 1, justifyContent: 'flex-end', paddingTop: 220, paddingHorizontal: gutter, paddingBottom: 18 },
  headline: { color: colors.text, fontSize: 21, fontWeight: '700', letterSpacing: -0.4 },
  perk: { minHeight: 31, flexDirection: 'row', alignItems: 'center', gap: 11 },
  perkText: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '600' },
  plan: { flex: 1, minHeight: 104, borderRadius: 24, borderWidth: 2.5, backgroundColor: colors.surface, paddingHorizontal: 11, justifyContent: 'center', gap: 3 },
  planName: { color: colors.textSoft, fontSize: 15, fontWeight: '600' },
  planPrice: { color: colors.text, fontSize: 18, fontWeight: '800' },
  planDetail: { color: colors.textSecondary, fontSize: 13 },
  badge: { position: 'absolute', right: 6, top: -15, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 4, transform: [{ rotate: '3deg' }] },
  badgeText: { color: colors.background, fontSize: 13, fontWeight: '800' },
  line: { position: 'absolute', left: 8, right: 60, top: 7, height: 3, borderRadius: 2 },
  stop: { width: 17, height: 17, borderRadius: 9, marginBottom: 7 },
  stopTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  stopBody: { color: colors.textSecondary, fontSize: 13 },
  waiting: { minHeight: 150, justifyContent: 'center', gap: 12 },
  cta: { borderRadius: 28, boxShadow: '0 0 34px rgba(187,213,255,0.32)' },
  terms: { color: colors.textSecondary, fontSize: 13, lineHeight: 17, textAlign: 'center', marginTop: 9 },
});
