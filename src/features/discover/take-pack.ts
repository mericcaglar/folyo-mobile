import { newSticker, usePacks } from '@/features/packs/store';
import { downloadSticker } from '@/shared/files';
import type { PackDetail } from './api';
import { FALLBACK_COLOR } from './pack-card';

/** Paketi telefona indirir, yerel kimliğini döner. Sohbet uygulamaları dosyayı telefondan ister. */
export async function takePack(pack: PackDetail): Promise<string> {
  const stickers = await Promise.all(
    pack.stickers.map(async (s) => ({
      ...newSticker(await downloadSticker(s.url, 'webp'), s.emojis),
      animated: s.animated,
      sound: s.audioUrl ? await downloadSticker(s.audioUrl, /\.opus($|\?)/.test(s.audioUrl) ? 'opus' : 'm4a') : undefined,
    })),
  );
  return usePacks.getState().saveTaken({
    name: pack.title, color: pack.color ?? FALLBACK_COLOR, stickers, from: { packId: pack.id, username: pack.owner.username },
  });
}
