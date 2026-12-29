import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, hologram } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Floating } from '@/shared/ui/living';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toastDone } from '@/shared/ui/toast';
import { savings, yearlyCost } from './plans';
import { planOf } from './store';
import { useSubscription } from './subscription';
import { useBuy } from './use-buy';
import { usePlans } from './use-plus';

const TALL = 108;

export function YearlySheet() {
  const t = useStrings();
  const language = useLanguage();
  const { data: plans } = usePlans();
  const current = planOf(useSubscription().data?.plan);
  const { busy, buy } = useBuy();
  const yearly = plans?.find((p) => p.id === 'yearly');
  const now = plans?.find((p) => p.id === current);
  const ready = yearly && now && now.id !== 'yearly' ? { yearly, now } : null;
  const total = ready && yearlyCost(ready.now).toLocaleString(language, { style: 'currency', currency: ready.now.currency });
  const percent = ready ? savings(ready.yearly, ready.now) : 0;

  return (
    <SheetBody>
      <Floating style={{ alignSelf: 'center' }}><Character id="ayi" face="gulen" size={132} /></Floating>
      <Title size={26} style={{ textAlign: 'center' }}>{t.yearlyTitle}</Title>
      {ready && total && (
        <>
          <Body style={{ textAlign: 'center' }}>{t.yearlyBody(t.planNames[ready.now.id], total, ready.yearly.price)}</Body>
          <View style={styles.bars}>
            <View style={{ alignItems: 'center', gap: 8 }}>
              <View style={[styles.bar, continuous, { height: TALL }]} />
              <Text style={styles.label}>{t.planNames[ready.now.id]}</Text>
            </View>
            <View style={{ alignItems: 'center', gap: 8 }}>
              {percent > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{t.lessPercent(percent)}</Text></View>}
              <LinearGradient colors={hologram} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.bar, continuous, { height: Math.max(16, TALL * (1 - percent / 100)) }]} />
              <Text style={styles.label}>{t.planNames.yearly}</Text>
            </View>
          </View>
        </>
      )}
      <Button
        label={t.goYearly} disabled={!ready || busy}
        onPress={async () => {
          if (!ready || !(await buy(ready.yearly.pkg, true))) return;
          router.back();
          toastDone(t.planChanged);
        }}
      />
      <Button tone="plain" label={t.keepPlan} disabled={busy} onPress={() => router.back()} />
    </SheetBody>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 26, marginVertical: 14 },
  bar: { width: 92, borderRadius: 14, backgroundColor: '#3A3A41' },
  label: { color: colors.text, fontSize: 15, fontWeight: '700' },
  badge: { borderRadius: 9, paddingHorizontal: 11, paddingVertical: 5, backgroundColor: colors.text, transform: [{ rotate: '-3deg' }] },
  badgeText: { color: colors.background, fontSize: 13, fontWeight: '800' },
});
