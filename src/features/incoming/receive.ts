import { Skia } from '@shopify/react-native-skia';
import * as Crypto from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import { clearSharedPayloads, getResolvedSharedPayloadsAsync } from 'expo-sharing';
import { createVideoPlayer } from 'expo-video';

import { preparePhoto } from '@/features/create/pick-photo';
import { exportCut } from '@/features/cut/art';
import { type CutFailure, failureOf } from '@/features/cut/use-cut';
import type { LocalImage } from '@/features/draft/store';
import { loadFonts, loadImages } from '@/features/editor/assets';
import { exportSticker } from '@/features/editor/export';
import { type PhotoLayer, PHOTO_SIZE, STAGE } from '@/features/editor/layers';
import { createMaskAsync } from '@/modules/subject-cutout';

export type Incoming = { photos: string[]; video: string | null };
/** `cutout` null ise nesne bulunamadı; kişi parmağıyla çizer. */
export type CutPhoto = { photo: LocalImage; cutout: LocalImage | null; /** Neden kesilemedi. */ failure?: CutFailure };

const MAX_PHOTOS = 10;
const LOAD_TIMEOUT = 8000;

async function keep(uri: string) {
  const from = new File(uri);
  const to = new File(Paths.cache, `incoming-${Crypto.randomUUID()}${from.extension}`);
  await from.copy(to);
  return to.uri;
}

/** Paylaşılanı bir kez okur; uygulama yeniden açılınca tekrar gelmez. Bırakınca dosyalar da silinir, o yüzden önce kopyalanır. */
export async function takeIncoming(): Promise<Incoming> {
  try {
    const items = await getResolvedSharedPayloadsAsync();
    const of = (type: 'image' | 'video') => items.flatMap((item) => (item.contentType === type && item.contentUri ? [item.contentUri] : []));
    const [video] = of('video');
    return { photos: await Promise.all(of('image').slice(0, MAX_PHOTOS).map(keep)), video: video ? await keep(video) : null };
  } finally {
    clearSharedPayloads();
  }
}

export async function cutPhoto(uri: string): Promise<CutPhoto> {
  const photo = await preparePhoto(uri);
  try {
    const { uri: maskUri } = await createMaskAsync(photo.uri);
    const [picture, mask] = (await Promise.all([Skia.Data.fromURI(photo.uri), Skia.Data.fromURI(maskUri)])).map((data) => Skia.Image.MakeImageFromEncoded(data));
    if (!picture || !mask) throw new Error('Fotoğraf okunamadı');
    return { photo, cutout: await exportCut(picture, { x: 0, y: 0, width: photo.width, height: photo.height }, [{ kind: 'auto', mask }]) };
  } catch (error) {
    if (__DEV__) console.warn('Paylaşılan fotoğraf kesilemedi', error);
    return { photo, cutout: null, failure: failureOf(error) };
  }
}

/** Süslemeden, yalnız beyaz kenarıyla sticker yapar; dosya adını döner. */
export async function plainSticker({ uri, width, height }: LocalImage) {
  const layer: PhotoLayer = {
    id: 'plain', type: 'photo', uri, width, height, edge: 0, x: STAGE.width / 2, y: STAGE.height / 2, scale: 250 / PHOTO_SIZE, rotation: 0, flipped: false,
  };
  const [fonts, images] = await Promise.all([loadFonts(), loadImages([layer])]);
  if (!images.size) throw new Error('Kesilen fotoğraf okunamadı');
  return exportSticker([layer], fonts, images);
}

/** Saniye. */
export function videoLength(uri: string): Promise<number> {
  const player = createVideoPlayer(uri);
  return new Promise<number>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Video açılamadı')), LOAD_TIMEOUT);
    player.addListener('sourceLoad', ({ duration }) => {
      clearTimeout(timer);
      if (duration > 0) resolve(duration);
      else reject(new Error('Videonun süresi okunamadı'));
    });
  }).finally(() => player.release());
}
