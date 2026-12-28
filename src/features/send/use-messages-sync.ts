import { useEffect } from 'react';

import { chatShare } from '@/modules/chat-share';
import { usePacks } from '@/features/packs/store';
import { stickerUri } from '@/shared/files';
import { stickersFor } from './targets';

/** iMessage uzantısı uygulamanın dosyalarını göremez; paketler değiştikçe ortak klasöre kopyalanır. */
export function useMessagesSync() {
  const packs = usePacks((s) => s.packs);
  useEffect(() => {
    const files = packs.flatMap((pack) => stickersFor('imessage', pack)).map((s) => stickerUri(s.file));
    chatShare.syncMessages?.(files).catch((error) => console.warn('iMessage klasörü yenilenemedi', error));
  }, [packs]);
}
