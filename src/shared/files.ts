import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

const stickers = new Directory(Paths.document, 'stickers');

export const stickerUri = (file: string) => new File(stickers, file).uri;

export async function writeSticker(bytes: Uint8Array, extension: 'webp' | 'png') {
  if (!stickers.exists) stickers.create({ intermediates: true, idempotent: true });
  const name = `${Crypto.randomUUID()}.${extension}`;
  await new File(stickers, name).write(bytes);
  return name;
}

export async function writeTemporary(bytes: Uint8Array, extension: 'webp' | 'png') {
  const file = new File(Paths.cache, `${Crypto.randomUUID()}.${extension}`);
  await file.write(bytes);
  return file.uri;
}

export function deleteStickerFile(name: string) {
  const file = new File(stickers, name);
  if (file.exists) file.delete();
}
