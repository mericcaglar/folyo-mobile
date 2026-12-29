import * as Application from 'expo-application';
import { type ReactNode, useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { CAN_BUY, usePaid } from '@/features/plus/store';
import { api } from '@/shared/api/client';
import { problemText } from '@/shared/api/problem';
import { useStrings } from '@/shared/i18n';
import { SUPPORT_EMAIL } from '@/shared/links';
import { MOVE } from '@/shared/motion';
import { colors, continuous } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Icon } from '@/shared/ui/icon';
import { ListScreen } from '@/shared/ui/list-screen';
import { Floating } from '@/shared/ui/living';
import { Body, Button, text, Title } from '@/shared/ui/primitives';
import { toast, toastDone } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';

const IOS = Platform.OS === 'ios';
const SUBSCRIPTIONS = IOS ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions';

/** Dokununca cevabı açılan soru. */
function Question({ question, open, onPress, children }: { question: string; open: boolean; onPress: () => void; children: ReactNode }) {
  const [height, setHeight] = useState(0);
  const shown = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    shown.set(withTiming(open ? 1 : 0, MOVE));
  }, [open, shown]);
  const body = useAnimatedStyle(() => ({ height: height * shown.get(), opacity: shown.get() }));
  const arrow = useAnimatedStyle(() => ({ transform: [{ rotate: `${shown.get() * 90}deg` }] }));
  return (
    <View>
      <Touch accessibilityState={{ expanded: open }} onPress={onPress} style={styles.question}>
        <Text maxFontSizeMultiplier={1.4} style={[text.strong, { flex: 1 }]}>{question}</Text>
        <Animated.View style={arrow}><Icon name="next" size={18} weight={2.1} color={colors.textSecondary} /></Animated.View>
      </Touch>
      <Animated.View pointerEvents={open ? 'auto' : 'none'} accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'} style={[{ overflow: 'hidden' }, body]}>
        <View onLayout={(event) => setHeight(event.nativeEvent.layout.height)} style={styles.answer}>{children}</View>
      </Animated.View>
    </View>
  );
}

export function HelpScreen() {
  const t = useStrings();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>('sound');
  const manageUrl = usePaid((s) => s.paid?.manageUrl);
  const ready = message.trim().length >= 3;

  async function send() {
    setBusy(true);
    try {
      await api('/support', {
        method: 'POST',
        body: { message: message.trim(), platform: Platform.OS, appVersion: Application.nativeApplicationVersion ?? undefined },
      });
      setMessage('');
      toastDone(t.messageSent);
    } catch (error) {
      toast(problemText(error, t));
    } finally {
      setBusy(false);
    }
  }
  return (
    <ListScreen late title={t.listening}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Title size={30}>{t.listening}</Title>
        <Floating><Character id="cay" face="havali" size={96} /></Floating>
      </View>
      <View style={[styles.questions, continuous]}>
        {Object.entries(t.questions).filter(([id]) => id !== 'cancel' || CAN_BUY).map(([id, [question, answer]], i) => (
          <View key={id}>
            {i > 0 && <View style={styles.line} />}
            <Question question={question} open={open === id} onPress={() => setOpen(open === id ? null : id)}>
              <Body style={{ fontSize: 15, lineHeight: 21, color: '#C6C6CE' }}>{answer}</Body>
              {id === 'cancel' && (
                <Button
                  tone="secondary" label={t.manageInStore(IOS ? 'App Store' : 'Google Play')} style={{ minHeight: 44 }}
                  onPress={() => Linking.openURL(manageUrl ?? SUBSCRIPTIONS).catch(() => toast(t.actionFailed))}
                />
              )}
            </Question>
          </View>
        ))}
      </View>
      <View style={{ gap: 10 }}>
        <Text style={text.strong}>{t.writeToUs}</Text>
        <TextInput
          multiline maxLength={3000} accessibilityLabel={t.yourMessage} placeholder={t.yourMessageSample} placeholderTextColor={colors.placeholder}
          value={message} onChangeText={setMessage} style={[styles.card, styles.input, continuous]}
        />
        <Button label={t.send} disabled={!ready || busy} onPress={send} />
        <Button tone="plain" label={`${t.mailUs}: ${SUPPORT_EMAIL}`} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => toast(SUPPORT_EMAIL))} />
      </View>
    </ListScreen>
  );
}

const styles = StyleSheet.create({
  questions: { backgroundColor: colors.surface, borderRadius: 22, overflow: 'hidden' },
  line: { height: 1, marginLeft: 16, backgroundColor: 'rgba(255,255,255,0.08)' },
  question: { minHeight: 58, paddingVertical: 10, paddingLeft: 16, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  answer: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  card: { backgroundColor: colors.surface, borderRadius: 22, padding: 16 },
  input: { minHeight: 120, color: colors.text, fontSize: 17, textAlignVertical: 'top' },
});
