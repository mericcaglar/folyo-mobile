import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useIsPlus } from '@/features/characters/access';
import { useDraft } from '@/features/draft/store';
import { stickerUri } from '@/shared/files';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Icon } from '@/shared/ui/icon';
import { Button, IconButton, text, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { Touch } from '@/shared/ui/touch';
import { nextPack } from './next-pack';
import { FREE_PACKS, isOwn, MAX_STICKERS, type Pack, usePacks } from './store';

const NEW = 'new';

function PackRow({ pack, selected, onPress }: { pack: Pack; selected: boolean; onPress: () => void }) {
  const t = useStrings();
  const full = pack.stickers.length >= MAX_STICKERS;
  return (
    <Touch
      feedback="select" disabled={full} onPress={onPress}
      accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: full }}
      style={[styles.row, continuous, selected && styles.selected, full && { opacity: 0.5 }]}>
      <View style={[styles.thumb, continuous, { backgroundColor: pack.color }]}>
        {pack.stickers[0] && <Image source={{ uri: stickerUri(pack.stickers[0].file) }} contentFit="contain" style={{ width: 46, height: 46 }} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={text.strong}>{pack.name}</Text>
        <Text style={text.small}>{full ? t.packFull : t.stickers(pack.stickers.length)}</Text>
      </View>
      {selected && <Icon name="check" weight={3.2} />}
    </Touch>
  );
}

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
            style={[styles.row, continuous, choice === NEW && styles.selected]}>
            <View style={[styles.thumb, continuous, { backgroundColor: colors.surface3 }]}><Icon name="plus" /></View>
            <View style={{ flex: 1 }}>
              <Text style={text.strong}>{t.newPack}</Text>
              <Text style={text.small}>{t.newPackHint}</Text>
            </View>
            {choice === NEW && <Icon name="check" weight={3.2} />}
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
  preview: { width: 190, height: 190, alignSelf: 'center', marginBottom: 8 },
  row: { minHeight: 82, borderRadius: 24, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.surface, padding: 11, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 13 },
  selected: { borderColor: colors.text },
  thumb: { width: 58, height: 58, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 54, borderRadius: 18, backgroundColor: colors.surface2, color: colors.text, fontSize: 17, paddingHorizontal: 18 },
});
