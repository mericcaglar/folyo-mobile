import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Character } from '@/shared/ui/character';
import { Icon } from '@/shared/ui/icon';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { text, Title } from '@/shared/ui/primitives';
import { CHARACTERS, type CharacterId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { useCharacterAccess } from '@/features/characters/access';
import { DraftsRow } from './drafts-row';
import { pickPhoto } from './pick-photo';
import { pickVideo } from '@/features/video/make';
import { useShareTip } from '@/features/incoming/share-tip';
import { startDraft } from '@/features/draft/store';
import { colors, continuous, fonts, gutter } from '@/shared/theme';

export function CreateScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  useShareTip();

  const fromPhoto = async () => {
    setBusy(true);
    try {
      const photo = await pickPhoto();
      if (photo) {
        startDraft({ photo });
        router.push('/cut');
      }
    } catch {
      toast(t.photoFailed);
    } finally {
      setBusy(false);
    }
  };

  const fromVideo = async () => {
    setBusy(true);
    try {
      const video = await pickVideo();
      if (video) router.push({ pathname: '/video', params: { uri: video.uri, duration: String(video.duration) } });
    } catch (error) {
      console.warn('Video seçilemedi', error);
      toast(t.videoFailed);
    } finally {
      setBusy(false);
    }
  };

  const { isLocked, open } = useCharacterAccess();
  const fromCharacter = (id: CharacterId) => open(id, () => router.push({ pathname: '/characters/[id]', params: { id } }));

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingTop: insets.top + 10, paddingHorizontal: gutter, paddingBottom: insets.bottom + 90, gap: 12 }}>
      <Title size={32} style={{ marginBottom: 8 }}>{t.createTitle}</Title>
      <DraftsRow />
      <Touch disabled={busy} onPress={fromPhoto} style={[styles.card, continuous, { height: 172, backgroundColor: colors.text }]}>
        <Text style={[styles.cardTitle, { color: colors.background }]}>{t.photoCard}</Text>
        <View style={styles.pill}>
          <Icon name="photo" size={18} />
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{t.gallery}</Text>
        </View>
        <Image source={require('@/assets/foto/kedi.webp')} contentFit="contain" style={styles.photoArt} />
      </Touch>
      <Touch disabled={busy} onPress={fromVideo}>
        <LinearGradient colors={['#5B3FD9', '#A08BFF']} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={[styles.card, continuous, { height: 136 }]}>
          <Text style={[styles.cardTitle, { fontSize: 19, lineHeight: 23 }]}>{t.videoCard}</Text>
          <Text style={styles.cardBody}>{t.videoCardBody}</Text>
          <Image source={require('@/assets/foto/kopek.webp')} contentFit="contain" style={styles.videoArt} />
        </LinearGradient>
      </Touch>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Touch onPress={() => router.push('/ai')} style={[styles.small, continuous]}>
          <Text style={styles.smallTitle}>{t.aiCard}</Text>
          <Text style={text.small}>{t.aiCardBody}</Text>
          <Character id="beyin" face="gulen" size={64} style={styles.smallArt} />
        </Touch>
        <Touch onPress={() => router.push('/ai/photo')} style={[styles.small, continuous]}>
          <Text style={styles.smallTitle}>{t.ai3d}</Text>
          <Text style={text.small}>{t.ai3dBody}</Text>
          <Character id="uzayli" face="havali" size={64} style={styles.smallArt} />
        </Touch>
      </View>
      <Touch accessibilityRole="link" onPress={() => router.push('/characters')} style={styles.more}>
        <Text style={text.strong}>{t.characters}</Text>
        <Icon name="next" size={20} color={colors.textSecondary} />
      </Touch>
      <FlatList
        horizontal
        data={CHARACTERS}
        keyExtractor={(c) => c.id}
        initialNumToRender={6}
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -gutter }}
        contentContainerStyle={{ paddingHorizontal: gutter, gap: 10 }}
        renderItem={({ item }) => (
          <Touch accessibilityLabel={t.characterNames[item.id]} onPress={() => fromCharacter(item.id)} style={[styles.character, continuous]}>
            <Character id={item.id} face="gulen" size={74} style={{ opacity: isLocked(item.id) ? 0.45 : 1 }} />
            {isLocked(item.id) && <View style={styles.lock}><Icon name="lock" size={14} color={colors.background} /></View>}
          </Touch>
        )}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 32, overflow: 'hidden', padding: 20, justifyContent: 'space-between' },
  cardTitle: { fontFamily: fonts.heading, color: '#FFFFFF', fontSize: 23, lineHeight: 28, letterSpacing: -1 },
  cardBody: { color: '#FFFFFF', fontSize: 14, lineHeight: 19, width: '58%' },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.background, borderRadius: 20, paddingHorizontal: 15, height: 40 },
  photoArt: { position: 'absolute', right: -14, bottom: -12, width: 156, height: 156 },
  videoArt: { position: 'absolute', right: -10, bottom: -14, width: 138, height: 138 },
  small: { flex: 1, height: 108, borderRadius: 26, backgroundColor: colors.surface2, padding: 14, overflow: 'hidden' },
  smallTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  smallArt: { position: 'absolute', right: 0, bottom: -4 },
  more: { minHeight: 44, marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lock: { position: 'absolute', right: 6, top: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: '#CFE3FF', alignItems: 'center', justifyContent: 'center' },
  character: { width: 88, height: 88, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
