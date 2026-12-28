import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useIsPlus } from '@/features/plus/use-plus';
import { useDraft } from '@/features/draft/store';
import { stickerUri } from '@/shared/files';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Button, IconButton, text, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { Touch } from '@/shared/ui/touch';
import { nextPack } from './next-pack';
import { CheckMark, packRow, PackRow } from './pack-row';
import { FREE_PACKS, isOwn, MAX_STICKERS, usePacks } from './store';

const NEW = 'new';

export function ChoosePackScreen() {
  const t = useStrings();
  const allPacks = usePacks((s) => s.packs);
  // Keşfet'ten alınan paket başkasınındır; içine sticker konmaz, sınırdan yemez.
  const packs = allPacks.filter(isOwn);
  const result = useDraft((s) => s.result);
  const available = packs.find((p) => p.stickers.length < MAX_STICKERS);
  const [choice, setChoice] = useState(() => {
    const wanted = packs.find((p) => p.id === nextPack());
    return (wanted && wanted.stickers.length < MAX_STICKERS ? wanted : available)?.id ?? NEW;
  });
  const limited = !useIsPlus() && packs.length >= FREE_PACKS;
  const [name, setName] = useState('');

  const next = () => {
    if (choice !== NEW) router.push({ pathname: '/pack/emoji', params: { packId: choice } });
    else if (limited) router.push('/pack/limit');
    else router.push({ pathname: '/pack/emoji', params: { name: name.trim() || t.packDefault } });
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Screen>
        <TopBar left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} title={t.addToPack} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 12 }}>
          {result && <Image source={{ uri: stickerUri(result) }} contentFit="contain" style={styles.preview} />}
          {packs.map((pack) => <PackRow key={pack.id} pack={pack} selected={choice === pack.id} onPress={() => setChoice(pack.id)} />)}
          <Touch
            feedback="select" onPress={() => setChoice(NEW)}
            accessibilityRole="radio" accessibilityState={{ checked: choice === NEW }}
            style={[packRow.row, continuous, choice === NEW && packRow.selected]}>
            <FoilBag width={48} color="#5AA9FF" title=""><Character id="bulut" face="gulen" size={35} /></FoilBag>
            <View style={{ flex: 1 }}>
              <Text style={text.strong}>{t.newPack}</Text>
              <Text style={text.small}>{t.newPackHint}</Text>
            </View>
            <CheckMark on={choice === NEW} />
          </Touch>
          {choice === NEW && !limited && (
            <TextInput
              accessibilityLabel={t.packName} value={name} onChangeText={setName} maxLength={30} returnKeyType="done"
              placeholder={t.packDefault} placeholderTextColor={colors.placeholder} style={[styles.input, continuous]}
            />
          )}
        </ScrollView>
        <Button label={t.addToPack} disabled={!result} onPress={next} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  preview: { width: 214, height: 214, transform: [{ rotate: '-3deg' }], alignSelf: 'center', marginBottom: 8 },
  input: { minHeight: 54, borderRadius: 18, backgroundColor: colors.surface2, color: colors.text, fontSize: 17, paddingHorizontal: 18 },
});
