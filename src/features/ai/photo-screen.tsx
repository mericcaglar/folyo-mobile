import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { pickPhoto } from '@/features/create/pick-photo';
import { useMe } from '@/features/people/api';
import type { FaceId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Icon } from '@/shared/ui/icon';
import { Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Rows, SwitchRow } from '@/shared/ui/rows';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { useQuota } from './api';
import { QuotaBadge } from './text-screen';
import { useDraw, useSelfie } from './use-draw';

const FACES: FaceId[] = ['kahkaha', 'kizgin', 'asik', 'havali', 'aglayan', 'dil', 'uykulu', 'saskin'];

export function AiPhotoScreen() {
  const t = useStrings();
  const photo = useSelfie((s) => s.photo);
  const consent = useMe().data?.aiPhotoConsent;
  const count = useQuota().data?.next?.stickers ?? FACES.length;
  const [mine, setMine] = useState(false);
  const [picking, setPicking] = useState(false);
  const { busy, draw } = useDraw();

  async function pick() {
    setPicking(true);
    try {
      const picked = await pickPhoto();
      if (picked) {
        useSelfie.setState({ photo: picked });
        setMine(false);
      }
    } catch {
      toast(t.photoFailed);
    } finally {
      setPicking(false);
    }
  }

  function start() {
    if (!photo) return pick();
    if (!consent) return router.push('/ai/consent');
    return draw({ kind: 'photo', photo: photo.uri, style: 'pelus' });
  }

  return (
    <Screen>
      <Glow color="#8A6BFF" opacity={0.33} y="20%" />
      <TopBar left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} right={<QuotaBadge />} />
      <ScrollView showsVerticalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={styles.page}>
        <Title size={30}>{t.selfieTitle}</Title>
        <View style={styles.pair}>
          <Touch accessibilityLabel={photo ? t.changePhoto : t.pickSelfie} disabled={picking} onPress={pick} style={[styles.photo, continuous]}>
            {photo ? <Image source={{ uri: photo.uri }} contentFit="cover" transition={160} style={StyleSheet.absoluteFill} /> : (
              <>
                <Icon name="plus" size={28} color={colors.textSecondary} />
                <Text maxFontSizeMultiplier={1.3} style={styles.photoText}>{t.yourSelfie}</Text>
              </>
            )}
          </Touch>
          <Icon name="next" size={26} color={colors.textSecondary} />
          <Character id="uzayli" face="gulen" size={150} style={{ transform: [{ rotate: '3deg' }], marginLeft: -8 }} />
        </View>
        <Text accessibilityRole="header" style={styles.heading}>{t.selfieFaces(count)}</Text>
        <View style={styles.faces}>
          {FACES.slice(0, count).map((face) => (
            <View key={face} style={[styles.face, continuous]}><Character id="uzayli" face={face} size={64} /></View>
          ))}
        </View>
        {photo && (
          <View style={{ marginTop: 14 }}>
            <Rows><SwitchRow icon="user" title={t.selfieMine} detail={t.selfieAllowed} value={mine} onChange={setMine} /></Rows>
          </View>
        )}
      </ScrollView>
      <Button
        icon={photo ? 'auto' : 'photo'} disabled={busy || picking || Boolean(photo && !mine)} onPress={start}
        label={busy ? t.aiStarting : photo ? t.selfieMake(count) : t.pickSelfie}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: gutter, paddingBottom: 20 },
  pair: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20 },
  photo: { width: 144, height: 188, borderRadius: 28, overflow: 'hidden', backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center', gap: 6, transform: [{ rotate: '-3deg' }] },
  photoText: { color: colors.textSecondary, fontSize: 14, fontWeight: '600' },
  heading: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 22, marginBottom: 10 },
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  face: { width: '23%', flexGrow: 1, height: 80, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
