import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { releaseResult, useDraft } from '@/features/draft/store';
import { countSticker } from '@/features/plus/prompts';
import { stickerUri } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { StickerArt } from '@/shared/ui/sticker-art';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { forgetNextPack } from './next-pack';
import { saveStickers } from './save-sticker';
import { newSticker, usePacks } from './store';
import { suggestEmojis } from './suggest-emojis';

const EMOJIS = ['🥶', '😴', '😂', '🙄', '😭', '😡', '❤️', '😎', '🤔', '🐶'];
const MAX = 3;

export function EmojiSheet() {
  const t = useStrings();
  const { packId, name, single } = useLocalSearchParams<{ packId?: string; name?: string; single?: string }>();
  // Kaydedince taslak boşalır; sayfa kapanırken resim kaybolmasın.
  const [{ result, resultKind, layers }] = useState(useDraft.getState);
  const [chosen, setChosen] = useState<string[]>(() => suggestEmojis(layers ?? []));
  const [saving, setSaving] = useState(false);

  /** Dördüncü seçilince en eskisi çıkar. */
  const toggle = (emoji: string) => setChosen(chosen.includes(emoji) ? chosen.filter((e) => e !== emoji) : [...chosen, emoji].slice(-MAX));

  const save = () => {
    const { result, resultKind, color } = useDraft.getState();
    if (!result) return;
    setSaving(true);
    try {
      const sticker = { ...newSticker(result, chosen), ...resultKind };
      const id = single
        ? usePacks.getState().addSingle(sticker, t.singlesPack)
        : saveStickers([sticker], packId ? { packId } : { name: name ?? t.packDefault, color });
      countSticker();
      releaseResult();
      forgetNextPack();
      router.dismissTo('/packs');
      router.push(single ? { pathname: '/publish/[id]', params: { id, sticker: sticker.id } } : { pathname: '/pack/ready', params: { id } });
    } catch {
      haptic.error();
      toast(t.saveFailed);
      setSaving(false);
    }
  };

  return (
    <SheetBody>
      <View style={styles.head}>
        <View style={{ flex: 1, gap: 7 }}>
          <Title size={25}>{t.emojiTitle}</Title>
          <Body style={{ fontSize: 15, lineHeight: 21 }}>{t.emojiBody}</Body>
        </View>
        {result && <View style={{ transform: [{ rotate: '5deg' }] }}><StickerArt uri={stickerUri(result)} framed={resultKind.animated} size={92} /></View>}
      </View>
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
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 10 },
  emoji: { flexBasis: '17%', flexGrow: 1, height: 60, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#29292E', alignItems: 'center', justifyContent: 'center' },
});
