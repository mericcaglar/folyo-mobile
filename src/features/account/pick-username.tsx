import { type ReactNode, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { updateMe, useMe } from '@/features/people/api';
import { errorCode } from '@/shared/api/errors';
import type { FaceId } from '@/shared/characters';
import { haptic } from '@/shared/haptics';
import { problemText } from '@/shared/api/problem';
import { useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { Touch } from '@/shared/ui/touch';
import { toast } from '@/shared/ui/toast';
import { setUsernameAnswer, type UsernameState, useUsernameIdeas, useUsernameState } from './use-username';
import { cleanUsername } from './username';
import { UsernameField } from './username-field';

const LOOK: Record<UsernameState, { face: FaceId; ring: string; color: string }> = {
  short: { face: 'normal', ring: '#5A5A63', color: colors.textSecondary },
  checking: { face: 'saskin', ring: '#5A5A63', color: colors.textSecondary },
  offline: { face: 'uykulu', ring: '#5A5A63', color: colors.textSecondary },
  free: { face: 'kahkaha', ring: '#2FBF83', color: '#5FD6A4' },
  taken: { face: 'kizgin', ring: '#FF7A7A', color: '#FF9A9A' },
  rude: { face: 'kizgin', ring: '#FF7A7A', color: '#FF9A9A' },
};
/** Klavye açıkken düğmenin altında kalan boşluk. */
const ABOVE_KEYBOARD = 12;

/** Ad seçme. Karşılamada ve adı olmayan kişi ilk kez paket yayınlarken çıkar. */
export function PickUsername({ top, onDone, onOffline }: {
  top: ReactNode; onDone: () => void;
  /** Verilirse internet yokken ad seçmeden geçilebilir. */
  onOffline?: () => void;
}) {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { data: me } = useMe();
  const [name, setName] = useState(me?.username ?? '');
  const [busy, setBusy] = useState(false);
  const state = useUsernameState(name);
  const ideas = useUsernameIdeas(state === 'taken' ? name : null);
  const look = LOOK[state];
  const skip = state === 'offline' ? onOffline : undefined;
  const bottom = Math.max(insets.bottom, 16) + 4;

  // Küçük ekranda ya da büyük yazıda kutu ve durum yazısı klavyenin üstünde kalsın.
  const scroll = useRef<ScrollViewInstance>(null);
  const layout = useRef({ view: 0, needed: 0 });
  const keepVisible = (next: Partial<typeof layout.current>) => {
    Object.assign(layout.current, next);
    const { view, needed } = layout.current;
    if (view && needed > view) scroll.current?.scrollTo({ y: needed - view, animated: true });
  };

  async function submit() {
    if (busy) return;
    if (skip) return skip();
    if (state !== 'free') return;
    setBusy(true);
    try {
      await updateMe({ username: name });
      onDone();
    } catch (error) {
      const code = errorCode(error);
      if (code === 'username_taken') setUsernameAnswer(name, 'taken');
      else if (code === 'text_not_allowed') setUsernameAnswer(name, 'rude');
      else toast(problemText(error, t));
      haptic.error();
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={ABOVE_KEYBOARD - bottom} style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1, paddingTop: insets.top + 6, paddingBottom: bottom }}>
        <View style={{ paddingHorizontal: gutter }}>{top}</View>
        <ScrollView
          ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 12 }}
          keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          onLayout={(event) => keepVisible({ view: event.nativeEvent.layout.height })}>
          <View onLayout={(event) => keepVisible({ needed: event.nativeEvent.layout.height })}>
            <View style={styles.head}>
              <Title size={31} style={{ flex: 1 }}>{t.pickNameTitle}</Title>
              <Character id="koala" face={look.face} size={88} style={{ transform: [{ rotate: '7deg' }] }} />
            </View>
            <Body style={{ marginTop: 8, marginBottom: 16 }}>{t.pickNameBody}</Body>
            <UsernameField
              autoFocus value={name} onChange={(text) => setName(cleanUsername(text))} ring={look.ring} checked={state === 'free'}
              submitBehavior="submit" onSubmitEditing={submit}
            />
            <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.4} style={[styles.status, { color: look.color }]}>{t.usernameStatus[state]}</Text>
          </View>
          <View style={styles.ideas}>
            {ideas.map((idea) => (
              <Touch key={idea} onPress={() => setName(idea)} style={styles.idea}>
                <Text maxFontSizeMultiplier={1.3} style={styles.ideaText}>{idea}</Text>
              </Touch>
            ))}
          </View>
        </ScrollView>
        <View style={{ paddingHorizontal: gutter, paddingTop: 8 }}>
          <Button label={skip ? t.next : t.pickNameDone} disabled={busy || !(skip || state === 'free')} onPress={submit} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  status: { minHeight: 20, marginTop: 9, paddingHorizontal: 20, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, minHeight: 44 },
  idea: { minHeight: 44, borderRadius: 22, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: colors.surface2 },
  ideaText: { color: colors.text, fontSize: 15, fontWeight: '600' },
});
