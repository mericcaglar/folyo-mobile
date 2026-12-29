import { router } from 'expo-router';

import { type Strings, useLanguage, useStrings } from '@/shared/i18n';
import { compact } from '@/shared/format';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Touch } from '@/shared/ui/touch';
import type { PackCard } from './api';

export const FALLBACK_COLOR = '#7A5CFF';

/** Kapaktaki sticker. */
export const remoteCover = ({ covers: [first] }: PackCard) => first && { uri: first.url, moves: first.animated };

/** "6 sticker, sesli" */
export const packSize = (pack: PackCard, t: Strings) => t.stickers(pack.stickerCount) + (pack.hasAudio ? `, ${t.withSound}` : '');

export function PublicPackCard({ pack, width, subtitle }: { pack: PackCard; width: number; subtitle?: string }) {
  const t = useStrings();
  const language = useLanguage();
  return (
    <Touch
      accessibilityLabel={`${pack.title}, ${t.stickers(pack.stickerCount)}`}
      onPress={() => router.push({ pathname: '/p/[id]', params: { id: pack.id } })}>
      <FoilBag
        width={width}
        color={pack.color ?? FALLBACK_COLOR}
        title={pack.title}
        subtitle={subtitle ?? (pack.takeCount ? t.gotIt(compact(pack.takeCount, language)) : packSize(pack, t))}
        cover={remoteCover(pack)}
      />
    </Touch>
  );
}
