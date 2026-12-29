import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { chatShare } from '@/modules/chat-share';
import { useAdHistory } from '@/features/ads/history';
import { track } from '@/features/analytics/adjust';
import { askForReview } from '@/features/growth/review-prompt';
import { type Pack, usePacks } from '@/features/packs/store';
import { stickerFile, stickerUri, writeTemporary } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { toast } from '@/shared/ui/toast';
import { animateWebp } from '@/shared/webp';
import { type ChatApp, stickersFor } from './targets';

export type SendStep = 'ready' | 'ask' | 'done' | 'old';

const payload = (target: ChatApp, pack: Pack) =>
  stickersFor(target, pack).map((s) => ({
    uri: stickerUri(s.file), emojis: s.emojis, soundUri: s.sound && stickerUri(s.sound),
  }));

/** WhatsApp hareketli ve durağanı aynı pakette almaz; durağanlar iki aynı kareli hareketliye çevrilir. */
const allMoving = (pack: Pack, stickers: ReturnType<typeof payload>) =>
  Promise.all(stickers.map(async (sticker, i) => {
    if (pack.stickers[i].animated) return sticker;
    const bytes = await stickerFile(pack.stickers[i].file).bytes();
    return { ...sticker, uri: await writeTemporary(animateWebp([{ bytes, durationMs: 500 }, { bytes, durationMs: 500 }]), 'webp') };
  }));

/** Sohbet uygulamasına gidiş ve dönüş. */
export function useSend(target: ChatApp, pack: Pack | undefined) {
  const t = useStrings();
  const { markInWhatsApp, markInTelegram } = usePacks.getState();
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
    if (target === 'telegram' && pack) markInTelegram(pack.id);
    useAdHistory.setState(({ packsSent }) => ({ packsSent: packsSent + 1 }));
    track('pack_sent', { to: target });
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
        const animated = pack.stickers.some((s) => s.animated);
        const result = await chatShare.addToWhatsApp({
          // WhatsApp durağan bir paketi sonradan hareketliye çevirmez; o hali ayrı paket sayılır.
          id: animated ? `${pack.id}-a` : pack.id, name: pack.name, publisher: 'Folyo', version: String(pack.updatedAt),
          animated, stickers: animated ? await allMoving(pack, payload(target, pack)) : payload(target, pack),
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
