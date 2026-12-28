import { router } from 'expo-router';
import { useState } from 'react';
import { create } from 'zustand';

import type { LocalImage } from '@/features/draft/store';
import { errorCode, OfflineError } from '@/shared/api/errors';
import { useStrings } from '@/shared/i18n';
import { toast } from '@/shared/ui/toast';
import { createJob, type Order } from './api';

/** Çizilecek selfie; izin ekranına taşınır, diske kaydedilmez. */
export const useSelfie = create<{ photo: LocalImage | null }>(() => ({ photo: null }));

/** Çizimi başlatır ve bekleme ekranına geçer. */
export function useDraw() {
  const t = useStrings();
  const [busy, setBusy] = useState(false);

  async function draw(order: Order, before?: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await before?.();
      const job = await createJob(order);
      useSelfie.setState({ photo: null });
      router.dismissTo('/create');
      router.push({ pathname: '/ai/[id]', params: { id: job.id } });
    } catch (error) {
      const code = errorCode(error);
      if (code === 'ai_quota_exceeded') router.push('/ai/limit');
      else if (code === 'photo_consent_required') router.push('/ai/consent');
      else if (error instanceof OfflineError) toast(t.offline);
      else if (code === 'prompt_not_allowed') toast(t.aiNotAllowed);
      else if (code === 'ai_unavailable' || code === 'ai_busy') toast(t.aiClosed);
      else toast(t.actionFailed);
    } finally {
      setBusy(false);
    }
  }
  return { busy, draw };
}
