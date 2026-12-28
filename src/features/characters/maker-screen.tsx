import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { setResult, startDraft } from '@/features/draft/store';
import { useIsPlus } from '@/features/plus/use-plus';
import { exportCharacter } from '@/features/editor/export';
import { MAX_TEXT } from '@/features/editor/layers';
import { WordArt } from '@/features/editor/word-art';
import { FREE_PACKS, isOwn, MIN_STICKERS, usePacks } from '@/features/packs/store';
import { characterColor, CHARACTERS, type CharacterId, FACE_IDS, type FaceId } from '@/shared/characters';
import { haptic } from '@/shared/haptics';
import { useLanguage, useStrings } from '@/shared/i18n';
import { colors, continuous, gutter, mix } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Swap } from '@/shared/ui/living';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { useCharacterAccess } from './access';
import { makeCharacterPack } from './make-pack';

const random = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export function MakerScreen() {
  const t = useStrings();
  const language = useLanguage();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ id: CharacterId; face?: FaceId }>();
  const { isLocked } = useCharacterAccess();
  const plus = useIsPlus();
  const [id, setId] = useState(params.id);
  const [face, setFace] = useState<FaceId>(params.face ?? 'gulen');
  /** Boşsa suratın kendi yazısı kullanılır. */
  const [typed, setTyped] = useState<string | null>(null);
  const [whole, setWhole] = useState(false);
  const [left, setLeft] = useState<ReadonlySet<FaceId>>(new Set());
  const [busy, setBusy] = useState<number | null>(null);
  const word = typed ?? t.faceWords[face];
  const name = t.characterNames[id];
  const color = characterColor(id);
  const chosen = FACE_IDS.filter((f) => !left.has(f));
  const cell = (width - gutter * 2 - 18) / 3;

  function shuffle() {
    setId(random(CHARACTERS.filter((c) => c.id !== id && !isLocked(c.id))).id);
    setFace(random(FACE_IDS));
    setTyped(null);
    setLeft(new Set());
  }

  function toggle(f: FaceId) {
    const next = new Set(left);
    if (!next.delete(f)) next.add(f);
    if (FACE_IDS.length - next.size < MIN_STICKERS) haptic.warning();
    else setLeft(next);
  }

  async function run(work: () => Promise<void>) {
    if (busy !== null) return;
    setBusy(0);
    try {
      await work();
    } catch (error) {
      console.warn('Karakter çizilemedi', error);
      toast(t.saveFailed);
    } finally {
      setBusy(null);
    }
  }

  const single = () => run(async () => {
    const file = await exportCharacter(id, face, word.trim());
    startDraft({ character: id, color });
    setResult(file);
    router.push('/pack/choose');
  });

  const pack = (next: 'send' | 'publish') => {
    if (!plus && usePacks.getState().packs.filter(isOwn).length >= FREE_PACKS) return router.push('/pack/limit');
    return run(async () => {
      const packId = await makeCharacterPack(id, name, chosen, t.faceWords, setBusy);
      haptic.success();
      router.dismissTo('/packs');
      if (next === 'send') router.push({ pathname: '/send', params: { id: packId } });
      else router.push({ pathname: '/publish/[id]', params: { id: packId } });
    });
  };

  if (whole) {
    return (
      <Screen>
        <Glow color={color} opacity={0.3} y="8%" />
        <TopBar left={<IconButton name="back" label={t.back} disabled={busy !== null} onPress={() => setWhole(false)} />} />
        <Animated.View entering={FadeIn.duration(180)} style={{ flex: 1 }}>
          <Title size={28}>{t.packReady}</Title>
          <Body style={{ marginTop: 5 }}>{t.dropUnwanted}</Body>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.grid}>
            {FACE_IDS.map((f) => {
              const out = left.has(f);
              return (
                <Touch
                  key={f} feedback="select" disabled={busy !== null} accessibilityRole="checkbox" accessibilityState={{ checked: !out }}
                  accessibilityLabel={t.faceNames[f]} onPress={() => toggle(f)}
                  style={[styles.sticker, continuous, { width: cell, opacity: out ? 0.25 : 1 }]}>
                  <Character id={id} face={f} size={84} />
                  <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.stickerText}>{t.faceWords[f]}</Text>
                </Touch>
              );
            })}
          </ScrollView>
        </Animated.View>
        <Button icon="chat" disabled={busy !== null} label={busy !== null ? t.making(busy, chosen.length) : t.addToChatCount(chosen.length)} onPress={() => pack('send')} />
        <Button tone="plain" label={t.postIt} disabled={busy !== null} onPress={() => pack('publish')} />
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen>
        <TopBar
          left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} title={name}
          right={<IconButton name="shuffle" label={t.shuffle} onPress={shuffle} />}
        />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 12, paddingBottom: 14 }}>
          <View style={[styles.stage, continuous, { backgroundColor: mix(color, '#1A1A1D', 0.45) }]}>
            <Swap on={`${id}-${face}`} style={{ marginTop: -26 }}>
              <Character id={id} face={face} size={270} />
            </Swap>
            <View style={styles.word}><WordArt text={word} width={width - gutter * 2} height={64} /></View>
          </View>
          <View style={styles.faces}>
            {FACE_IDS.map((f) => (
              <Touch
                key={f} feedback="select" accessibilityRole="radio" accessibilityLabel={t.faceNames[f]} accessibilityState={{ checked: f === face }}
                onPress={() => {
                  setFace(f);
                  setTyped(null);
                }}
                style={[styles.face, continuous, f === face && { borderColor: colors.text }]}>
                <Character id={id} face={f} size={46} />
              </Touch>
            ))}
          </View>
          <View style={[styles.field, continuous]}>
            <Text maxFontSizeMultiplier={1.3} style={{ color: colors.textSecondary, fontSize: 16 }}>{t.itsWord}</Text>
            <TextInput
              accessibilityLabel={t.textField} value={word} maxLength={MAX_TEXT} placeholder={t.canBeEmpty} placeholderTextColor={colors.placeholder}
              autoCorrect={false} autoCapitalize="characters" returnKeyType="done" onChangeText={(value) => setTyped(value.toLocaleUpperCase(language))}
              style={styles.input}
            />
          </View>
        </ScrollView>
        <View style={{ gap: 9 }}>
          <Button label={t.allTwelve} disabled={busy !== null} onPress={() => setWhole(true)} />
          <Button tone="secondary" label={t.justThis} disabled={busy !== null} onPress={single} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  stage: { height: 320, borderRadius: 36, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  word: { position: 'absolute', left: 0, right: 0, bottom: 8 },
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12 },
  face: { flexBasis: '14%', flexGrow: 1, height: 54, borderRadius: 19, borderWidth: 2.5, borderColor: 'transparent', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  field: { marginTop: 11, minHeight: 52, borderRadius: 19, backgroundColor: colors.surface, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  input: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '700', paddingVertical: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, paddingVertical: 16 },
  sticker: { height: 118, borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  stickerText: { color: colors.text, fontSize: 13, fontWeight: '700' },
});
