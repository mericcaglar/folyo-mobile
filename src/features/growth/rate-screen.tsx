import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import type { FaceId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { rateUrl } from '@/shared/links';
import { colors } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Icon } from '@/shared/ui/icon';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';

const FACES: FaceId[] = ['kizgin', 'aglayan', 'normal', 'gulen', 'asik'];

/** Kaç yıldız seçilirse seçilsin aynı düğme mağazayı açar; düşük puan ayrı yere yönlendirilmez. */
export function RateScreen() {
  const t = useStrings();
  const [stars, setStars] = useState(5);
  return (
    <Screen>
      <Glow color="#FFC02E" opacity={0.29} y="34%" />
      <TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View key={stars} entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} style={{ position: 'absolute' }}>
          <Character id="kedi" face={FACES[stars - 1]} size={270} />
        </Animated.View>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel={t.rateStars} style={styles.stars}>
        {FACES.map((face, i) => {
          const on = i < stars;
          return (
            <Touch key={face} feedback="select" accessibilityRole="radio" accessibilityLabel={t.rateStar(i + 1)} accessibilityState={{ checked: i + 1 === stars }} onPress={() => setStars(i + 1)} style={styles.star}>
              <Icon name="star" size={48} filled color={on ? '#FFC02E' : colors.surface3} />
            </Touch>
          );
        })}
      </View>
      <View accessibilityLiveRegion="polite" style={{ marginTop: 18, marginBottom: 28 }}>
        <Title size={28} style={{ textAlign: 'center' }}>{t.rateTitles[stars - 1]}</Title>
        <Body style={{ textAlign: 'center', marginTop: 10 }}>{t.rateBody}</Body>
      </View>
      <Button icon="star" label={t.rateStore} onPress={() => Linking.openURL(rateUrl).catch(() => toast(t.actionFailed))} />
      <Button tone="plain" label={t.rateWrite} onPress={() => router.replace('/settings/help')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', justifyContent: 'space-between' },
  star: { flex: 1, height: 64, alignItems: 'center', justifyContent: 'center' },
});
