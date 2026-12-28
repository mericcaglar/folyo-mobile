import { router } from 'expo-router';

import { useRewards } from '@/features/ads/rewards';
import { useIsPlus } from '@/features/plus/use-plus';
import type { CharacterId } from '@/shared/characters';

/** folyo+ içindeki 12 karakter. Kalan 52'si hep bedava. */
const LOCKED: ReadonlySet<CharacterId> = new Set<CharacterId>([
  'zurafa', 'rakun', 'kaplumbaga', 'ananas', 'boba', 'mantar', 'gunes', 'ates', 'kurukafa', 'balkabagi', 'kardanadam', 'beyin',
]);

/** `isLocked` kilit rozetini, `open` dokununca ne olacağını söyler. */
export function useCharacterAccess() {
  const plus = useIsPlus();
  const until = useRewards().data?.charactersUnlockedUntil;
  const isLocked = (id: CharacterId) => LOCKED.has(id) && !plus && !(until && Date.parse(until) > Date.now());
  return {
    isLocked,
    open: (id: CharacterId, then: () => void) => (isLocked(id) ? router.push({ pathname: '/characters/locked', params: { id } }) : then()),
  };
}
