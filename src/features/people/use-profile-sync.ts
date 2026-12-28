import { useEffect } from 'react';

import { toServerInterests } from '@/features/session/interests';
import { useSession } from '@/features/session/store';
import { queryClient } from '@/shared/api/query';
import { useLanguage } from '@/shared/i18n';
import { updateMe } from './api';

/** Seçilen ilgi alanlarını ve dili sunucuya yazar; akış ona göre sıralanır. Ağ yoksa sonraki açılışta dener. */
export function useProfileSync() {
  const { onboarded, guest, interests } = useSession();
  const locale = useLanguage();
  const active = onboarded && guest !== null;
  useEffect(() => {
    if (!active) return;
    // Boş liste yazılmaz: yeniden kuran misafirin sunucudaki seçimi silinirdi.
    updateMe({ locale, ...(interests.length > 0 && { interests: toServerInterests(interests) }) })
      .then(() => queryClient.invalidateQueries({ queryKey: ['feed'] }))
      .catch(() => {});
  }, [active, interests, locale]);
}
