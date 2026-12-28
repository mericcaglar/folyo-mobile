import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

import { startDraft } from '@/features/draft/store';
import { videoTools } from '@/modules/video-tools';
import { clipLength, frameCount } from './trim';

export type PickedVideo = { uri: string; duration: number };
const SIDE = 512;
const THUMBS = 7;
/** WhatsApp sticker sesi sınırı. */
const MAX_SOUND = 256 * 1024;

export async function pickVideo(): Promise<PickedVideo | null> {
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['videos'], preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current,
  });
  if (picked.canceled) return null;
  const { uri, duration } = picked.assets[0];
  if (!duration) throw new Error('Videonun süresi okunamadı');
  return { uri, duration: duration / 1000 };
}

export const thumbnails = async ({ uri, duration }: PickedVideo) =>
  (await videoTools().extractFrames(uri, { start: 0, duration, count: THUMBS, maxSide: 160, cut: false })).uris;

/** Seçilen anın karelerini ve sesini alır, editöre taslak olarak verir. */
export async function startVideoDraft({ uri, duration }: PickedVideo, start: number, options: { cut: boolean; sound: boolean }) {
  const length = clipLength(duration);
  const count = frameCount(length);
  const tools = videoTools();
  const { uris, width, height } = await tools.extractFrames(uri, { start, duration: length, count, maxSide: SIDE, cut: options.cut });
  const sound = options.sound ? await tools.extractAudio(uri, start, length) : null;
  const fits = sound !== null && new File(sound).size <= MAX_SOUND;
  startDraft({ cutout: { uri: uris[0], width, height }, motion: { frames: uris, frameMs: Math.round((length * 1000) / count), sound: fits ? sound : null } });
  return { silent: options.sound && !fits };
}
