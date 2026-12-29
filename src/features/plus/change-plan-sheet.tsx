import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Body, Button, text, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toastDone } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { aiPacksOf, type PlanId } from './plans';
import { planOf } from './store';
import { useSubscription } from './subscription';
import { useBuy } from './use-buy';
import { usePlans } from './use-plus';

export function ChangePlanSheet() {
  const t = useStrings();
  const { data: plans = [] } = usePlans();
  const current = planOf(useSubscription().data?.plan);
  const [choice, setChoice] = useState<PlanId | null>(null);
  const { busy, buy } = useBuy();
  const selected = choice ?? current;
  const next = plans.find((p) => p.id === choice && p.id !== current);

  return (
    <SheetBody>
      <Title size={25}>{t.changePlan}</Title>
      <Body style={{ marginBottom: 6 }}>{t.changePlanBody}</Body>
      {plans.map((plan) => (
        <Touch
          key={plan.id} feedback="select" accessibilityRole="radio" accessibilityState={{ checked: plan.id === selected }} onPress={() => setChoice(plan.id)}
          style={[styles.plan, continuous, { borderColor: plan.id === selected ? colors.text : 'transparent' }]}>
          <View style={{ flex: 1 }}>
            <Text style={text.strong}>{t.planNames[plan.id]}</Text>
            <Text style={text.small}>{plan.id === current ? t.currentPlan : plan.id === 'weekly' ? t.aiPerWeek(aiPacksOf(plan.id, false)) : t.aiPerMonth(aiPacksOf(plan.id, false))}</Text>
          </View>
          <Text style={styles.price}>{plan.price}</Text>
        </Touch>
      ))}
      <Button
        style={{ marginTop: 8 }} disabled={!next || busy} label={t.confirmInStore(Platform.OS === 'ios' ? 'App Store' : 'Google Play')}
        onPress={async () => {
          if (!next || !(await buy(next.pkg, true))) return;
          router.back();
          toastDone(t.planChanged);
        }}
      />
      <Button tone="plain" label={t.keepPlan} disabled={busy} onPress={() => router.back()} />
    </SheetBody>
  );
}

const styles = StyleSheet.create({
  plan: { minHeight: 74, borderRadius: 24, borderWidth: 2.5, backgroundColor: '#29292E', paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
  price: { color: colors.text, fontSize: 18, fontWeight: '800' },
});
