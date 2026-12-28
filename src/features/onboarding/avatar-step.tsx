import { Image } from 'expo-image';
import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useMe } from '@/features/people/api';
import { type Face, FaceOptions, saveFace } from '@/features/profile/face-picker';
import { errorCode } from '@/shared/api/errors';
import { characterColor } from '@/shared/characters';
import { problemText } from '@/shared/api/problem';
import { useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Floating, Swap } from '@/shared/ui/living';
import { Body, Button, text, Title } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';

const COLUMNS = 4;
const GAP = 12;
const PREVIEW = 132;

/** Kullanıcı adından sonra gelir: sunucu adı olmayana resim koydurmaz. */
export function AvatarStep({ top, onDone }: { top: ReactNode; onDone: () => void }) {
  const t = useStrings();
  const { data: me } = useMe();
  const [face, setFace] = useState<Face | null>(null);
  const [busy, setBusy] = useState(false);
  const size = Math.floor((useWindowDimensions().width - gutter * 2 - GAP * (COLUMNS - 1)) / COLUMNS);
  const character = face && 'character' in face ? face.character : null;
  const photo = face ? ('uri' in face ? face.uri : null) : (me?.avatarUrl ?? null);

  async function submit() {
    if (!face || busy) return;
    setBusy(true);
    try {
      await saveFace(face);
      onDone();
    } catch (error) {
      console.warn('Profil resmi konamadı', error);
      toast(errorCode(error) === 'image_not_allowed' ? t.usernameRude : problemText(error, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      {top}
      <ScrollView alwaysBounceVertical={false} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16 }}>
        <Title size={31}>{t.avatarTitle}</Title>
        <Body style={{ marginTop: 8 }}>{t.avatarBody}</Body>
        <View style={styles.stage}>
          <Floating>
            <Swap on={character ?? photo ?? 'bos'}>
              <View style={[styles.preview, { backgroundColor: character ? characterColor(character) : colors.surface2 }]}>
                {photo && !character
                  ? <Image source={{ uri: photo }} contentFit="cover" style={{ width: PREVIEW, height: PREVIEW }} />
                  : <Character id={character ?? 'koala'} face={character ? 'gulen' : 'saskin'} size={PREVIEW * 0.84} />}
              </View>
            </Swap>
          </Floating>
          <Text numberOfLines={1} style={[text.strong, { marginTop: 12 }]}>{me?.username ? `@${me.username}` : ' '}</Text>
        </View>
        <View accessibilityRole="radiogroup" style={styles.grid}>
          <FaceOptions value={face} onChange={setFace} size={size} disabled={busy} />
        </View>
      </ScrollView>
      <Button label={t.next} disabled={!face || busy} onPress={submit} />
      <Button tone="plain" label={t.notNow} disabled={busy} onPress={onDone} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', marginVertical: 16 },
  preview: { width: PREVIEW, height: PREVIEW, borderRadius: PREVIEW / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
});
