import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { chatShare } from '@/modules/chat-share';
import { askForReview } from '@/features/growth/review-prompt';
import { type Pack, usePacks } from '@/features/packs/store';
import { stickerUri } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { toast } from '@/shared/ui/toast';
import { type ChatApp, stickersFor } from './targets';

export type SendStep = 'ready' | 'ask' | 'done' | 'old';

const payload = (target: ChatApp, pack: Pack) =>
  stickersFor(target, pack).map((s) => ({
    uri: stickerUri(s.file), emojis: s.emojis, soundUri: s.sound && stickerUri(s.sound),
  }));

/** Sohbet uygulamasına gidiş ve dönüş. */
export function useSend(target: ChatApp, pack: Pack | undefined) {
  const t = useStrings();
  const markInWhatsApp = usePacks((s) => s.markInWhatsApp);
  const [step, setStep] = useState<SendStep>('ready');
  const [busy, setBusy] = useState(false);
  const away = useRef(false);

  // iPhone sonucu söylemez; kişi geri dönünce kendisine sorarız.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !away.current) return;
      away.current = false;
      setStep(target === 'imessage' ? 'done' : 'ask');
    });
    return () => subscription.remove();
  }, [target]);

  function finish() {
    if (target === 'whatsapp' && pack) markInWhatsApp(pack.id);
    haptic.success();
    setStep('done');
    askForReview();
  }

  async function open() {
    if (!pack || busy) return;
    setBusy(true);
    try {
      if (target === 'imessage') {
        away.current = true;
        await Linking.openURL('sms:');
      } else if (target === 'telegram') {
        await chatShare.addToTelegram(payload(target, pack));
        away.current = true;
      } else {
        const result = await chatShare.addToWhatsApp({
          id: pack.id, name: pack.name, publisher: 'folyo', version: String(pack.updatedAt),
          animated: pack.stickers.some((s) => s.animated), stickers: payload(target, pack),
        });
        if (result === 'added') finish();
        away.current = result === 'opened';
      }
    } catch (error) {
      away.current = false;
      const missing = (error as { code?: string }).code === 'ERR_APP_MISSING' && target !== 'imessage';
      if (!missing) console.warn('Gönderilemedi', error);
      toast(missing ? t.appMissing[target] : t.sendFailed);
    } finally {
      setBusy(false);
    }
  }

  const hasSound = pack?.stickers.some((s) => s.sound) ?? false;
  return {
    step, busy, open, finish,
    failed: () => setStep(target === 'whatsapp' && hasSound ? 'old' : 'ready'),
    retry: () => setStep('ready'),
    openChat: () => Linking.openURL(target === 'whatsapp' ? 'whatsapp://' : target === 'telegram' ? 'tg://' : 'sms:').catch(() => toast(t.sendFailed)),
  };
}
