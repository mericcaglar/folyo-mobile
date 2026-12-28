import { newSticker, type Sticker, usePacks } from '@/features/packs/store';
import { downloadSticker } from '@/shared/files';
import type { PackDetail, RemoteSticker } from './api';
import { FALLBACK_COLOR } from './pack-card';

/** Sticker'ı sesiyle birlikte telefona indirir. */
export const takeSticker = async (s: RemoteSticker): Promise<Sticker> => ({
  ...newSticker(await downloadSticker(s.url, 'webp'), s.emojis),
  animated: s.animated,
  sound: s.audioUrl ? await downloadSticker(s.audioUrl, /\.opus($|\?)/.test(s.audioUrl) ? 'opus' : 'm4a') : undefined,
});

/** Paketi telefona indirir, yerel kimliğini döner. Sohbet uygulamaları dosyayı telefondan ister. */
export async function takePack(pack: PackDetail): Promise<string> {
  const stickers = await Promise.all(pack.stickers.map(takeSticker));
  return usePacks.getState().saveTaken({
    name: pack.title, color: pack.color ?? FALLBACK_COLOR, stickers, from: { packId: pack.id, username: pack.owner.username },
  });
}
