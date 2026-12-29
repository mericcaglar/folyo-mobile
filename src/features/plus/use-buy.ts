import type { PurchasesPackage } from 'react-native-purchases';
import { useState } from 'react';

import { useMe } from '@/features/people/api';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { toast } from '@/shared/ui/toast';
import { buy, restore } from './store';

/** Ödeme sırasında düğmeler kilitlenir; vazgeçmek hata sayılmaz. */
export function useBuy() {
  const t = useStrings();
  const { data: me } = useMe();
  const [busy, setBusy] = useState(false);

  async function run(work: (userId: string) => Promise<boolean>) {
    if (busy) return false;
    if (!me) {
      toast(t.storeClosed);
      return false;
    }
    setBusy(true);
    try {
      const done = await work(me.id);
      if (done) haptic.success();
      return done;
    } catch (error) {
      console.warn('Ödeme tamamlanamadı', error);
      haptic.error();
      toast(t.purchaseFailed);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    buy: (pkg: PurchasesPackage, change = false) => run((id) => buy(id, pkg, change)),
    restore: () =>
      run(async (id) => {
        const found = await restore(id);
        if (!found) toast(t.nothingToRestore);
        return found;
      }),
  };
}
