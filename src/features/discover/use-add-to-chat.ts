import { router } from 'expo-router';
import { useState } from 'react';

import { useStrings } from '@/shared/i18n';
import { toast } from '@/shared/ui/toast';
import type { PackDetail } from './api';
import { takePack } from './take-pack';

/** Paketi indirip hangi sohbete ekleneceğini sorar. */
export function useAddToChat() {
  const t = useStrings();
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState(false);
  async function add(pack: PackDetail | undefined) {
    if (!pack || busy) return;
    setBusy(true);
    try {
      const id = await takePack(pack);
      setTaken(true);
      router.push({ pathname: '/send', params: { id } });
    } catch (problem) {
      console.warn('Paket indirilemedi', problem);
      toast(t.downloadFailed);
    } finally {
      setBusy(false);
    }
  }
  return { busy, taken, add };
}
