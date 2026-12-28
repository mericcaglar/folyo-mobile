import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { releaseResult, useDraft } from '@/features/draft/store';
import { countSticker } from '@/features/plus/prompts';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { forgetNextPack } from './next-pack';
import { saveSticker } from './save-sticker';

const EMOJIS = ['🥶', '😴', '😂', '🙄', '😭', '😡', '❤️', '😎', '🤔', '🐶'];
const MAX = 3;

export function EmojiSheet() {
  const t = useStrings();
  const { packId, name } = useLocalSearchParams<{ packId?: string; name?: string }>();
  const [chosen, setChosen] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const toggle = (emoji: string) => {
    if (chosen.includes(emoji)) setChosen(chosen.filter((e) => e !== emoji));
    else if (chosen.length < MAX) setChosen([...chosen, emoji]);
    else haptic.warning();
  };

  const save = async () => {
    const { result, resultKind, color } = useDraft.getState();
    if (!result) return;
    setSaving(true);
    try {
      const id = await saveSticker(result, chosen, packId ? { packId } : { name: name ?? t.packDefault, color }, resultKind);
      countSticker();
      releaseResult();
      forgetNextPack();
      router.dismissTo('/packs');
      router.push({ pathname: '/pack/ready', params: { id } });
    } catch {
      haptic.error();
      toast(t.saveFailed);
      setSaving(false);
    }
  };

  return (
    <SheetBody>
      <Title size={26}>{t.emojiTitle}</Title>
      <Body>{t.emojiBody}</Body>
      <View style={styles.grid}>
        {EMOJIS.map((emoji) => {
          const on = chosen.includes(emoji);
          return (
            <Touch
              key={emoji} feedback="select" onPress={() => toggle(emoji)}
              accessibilityLabel={emoji} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              style={[styles.emoji, continuous, on && { borderColor: colors.text, backgroundColor: colors.selected }]}>
              <Text allowFontScaling={false} style={{ fontSize: 30 }}>{emoji}</Text>
            </Touch>
          );
        })}
      </View>
      {/* Telegram her sticker için en az bir emoji ister. */}
      <Button label={t.emojiDone} disabled={!chosen.length || saving} onPress={save} />
    </SheetBody>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 10 },
  emoji: { flexBasis: '17%', flexGrow: 1, height: 60, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#29292E', alignItems: 'center', justifyContent: 'center' },
});
