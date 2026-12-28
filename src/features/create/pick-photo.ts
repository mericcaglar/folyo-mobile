import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import type { LocalImage } from '@/features/draft/store';

const MAX_SIDE = 1536;

/** EXIF yönü düzeltilir ve uzun kenar sınırlanır; maske ile piksel piksel örtüşsün. */
export async function preparePhoto(uri: string): Promise<LocalImage> {
  const context = ImageManipulator.manipulate(uri);
  let rendered = await context.renderAsync();
  if (Math.max(rendered.width, rendered.height) > MAX_SIDE) {
    context.resize(rendered.width >= rendered.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
    rendered = await context.renderAsync();
  }
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

/** Vazgeçilirse null. */
export async function pickPhoto(): Promise<LocalImage | null> {
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  return picked.canceled ? null : preparePhoto(picked.assets[0].uri);
}
