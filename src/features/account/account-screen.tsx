import { router, useLocalSearchParams } from 'expo-router';

import { useStrings } from '@/shared/i18n';
import { IconButton, TopBar } from '@/shared/ui/primitives';
import { PickUsername } from './pick-username';

/** Adı olmayan kişi paket yayınlarken ya da Profil'den açar. Giriş gerekmez. */
export function AccountScreen() {
  const t = useStrings();
  const { packId, sticker } = useLocalSearchParams<{ packId?: string; sticker?: string }>();
  return (
    <PickUsername
      top={<TopBar left={<IconButton name="close" label={t.close} onPress={() => router.back()} />} />}
      onDone={() => (packId ? router.replace({ pathname: '/publish/[id]', params: { id: packId, sticker } }) : router.back())}
    />
  );
}
