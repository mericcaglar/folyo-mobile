import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Character } from '@/shared/ui/character';
import { Ripple, Swinging } from '@/shared/ui/living';
import { Screen } from '@/shared/ui/screen';
import { Body, Button, Title } from '@/shared/ui/primitives';
import type { CharacterId, FaceId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { shouldAskTracking } from '@/features/ads/tracking';
import { registerDevice } from '@/features/people/use-push';
import { useSession } from '@/features/session/store';
import { dropIn } from '@/shared/motion';
import { colors, continuous } from '@/shared/theme';

function Sample({ character, face, color, name, time, body }: {
  character: CharacterId; face: FaceId; color: string; name: string; time: string; body: string;
}) {
  return (
    <View style={[styles.sample, continuous]}>
      <View style={[styles.avatar, continuous, { backgroundColor: color }]}><Character id={character} face={face} size={42} /></View>
      <View style={{ flex: 1 }}>
        <View style={styles.row}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.time}>{time}</Text>
        </View>
        <Text style={styles.sampleBody}>{body}</Text>
      </View>
    </View>
  );
}

/** Karşılamanın bildirim adımı, iPhone'da ardından reklam izni gelir; "Şimdi değil" diyene 3. paketinden sonra `/notify` olarak bir kez daha gelir. */
export function NotificationsScreen() {
  const t = useStrings();
  const { onboarded, finishOnboarding, setAskNotifyLater } = useSession();
  const [asking, setAsking] = useState(false);
  const finish = async () => {
    if (onboarded) router.back();
    else if (await shouldAskTracking().catch(() => false)) router.replace('/onboarding/tracking');
    else finishOnboarding();
  };
  const allow = async () => {
    setAsking(true);
    // Reddetse de, sistem hata verse de ekran kapanır.
    await Notifications.requestPermissionsAsync().catch(() => null);
    if (onboarded) registerDevice().catch((error) => console.warn('Bildirim kaydı olmadı', error));
    await finish();
  };
  const later = () => {
    if (!onboarded) setAskNotifyLater(true);
    finish();
  };
  return (
    <Screen style={{ overflow: 'hidden' }}>
      <Animated.View entering={dropIn(120)}>
        <Sample character="terlik" face="kizgin" color="#295CB7" name={t.sampleMom} time={t.now} body={t.sampleMomBody} />
      </Animated.View>
      <Animated.View entering={dropIn(200)} style={{ marginHorizontal: 12, marginTop: 9 }}>
        <Sample character="kalp" face="asik" color="#C31D36" name="@ornek.uzay" time={t.twoMinutes} body={t.sampleUserBody} />
      </Animated.View>
      <View style={styles.stage}>
        <Ripple size={250} color="#FFC02E" />
        <Ripple size={250} color="#FFC02E" delay={900} />
        <Swinging angle={7}><Character id="tavsan" face="saskin" size={190} /></Swinging>
      </View>
      <Title size={34}>{t.notifyTitle}</Title>
      <Body style={{ marginTop: 10, marginBottom: 22 }}>{t.notifyBody}</Body>
      <Button icon="bell" label={t.notifyOn} disabled={asking} onPress={allow} />
      <Button tone="plain" label={t.notNow} disabled={asking} onPress={later} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  sample: { borderRadius: 24, backgroundColor: colors.surface3, padding: 11, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 11 },
  avatar: { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  time: { color: colors.textSecondary, fontSize: 13 },
  sampleBody: { color: '#DADAE0', fontSize: 14, lineHeight: 19 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
