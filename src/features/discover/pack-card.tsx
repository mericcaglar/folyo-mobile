import { router } from 'expo-router';

import { useLanguage, useStrings } from '@/shared/i18n';
import { compact } from '@/shared/format';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Touch } from '@/shared/ui/touch';
import type { PackCard } from './api';

export const FALLBACK_COLOR = '#7A5CFF';

export function PublicPackCard({ pack, width }: { pack: PackCard; width: number }) {
  const t = useStrings();
  const language = useLanguage();
  const cover = pack.covers[0]?.url;
  return (
    <Touch
      accessibilityLabel={`${pack.title}, ${t.stickers(pack.stickerCount)}`}
      onPress={() => router.push({ pathname: '/p/[id]', params: { id: pack.id } })}>
      <FoilBag
        width={width}
        color={pack.color ?? FALLBACK_COLOR}
        title={pack.title}
        subtitle={pack.takeCount ? t.gotIt(compact(pack.takeCount, language)) : t.stickers(pack.stickerCount)}
        image={cover ? { uri: cover } : undefined}
      />
    </Touch>
  );
}
