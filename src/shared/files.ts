import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

const stickers = new Directory(Paths.document, 'stickers');

export const stickerFile = (file: string) => new File(stickers, file);
export const stickerUri = (file: string) => new File(stickers, file).uri;

function ensureFolder() {
  if (!stickers.exists) stickers.create({ intermediates: true, idempotent: true });
}

/** Keşfet'teki bir dosyayı indirir, dosya adını döner. */
export async function downloadSticker(url: string, extension: 'webp' | 'm4a' | 'opus') {
  ensureFolder();
  const name = `${Crypto.randomUUID()}.${extension}`;
  await File.downloadFileAsync(url, new File(stickers, name));
  return name;
}

export async function writeSticker(bytes: Uint8Array, extension: 'webp' | 'png') {
  ensureFolder();
  const name = `${Crypto.randomUUID()}.${extension}`;
  await new File(stickers, name).write(bytes);
  return name;
}

/** Geçici sesi sticker'ların yanına kopyalar, dosya adını döner. */
export function copySound(uri: string) {
  ensureFolder();
  const name = `${Crypto.randomUUID()}.m4a`;
  new File(uri).copy(new File(stickers, name));
  return name;
}

export async function writeTemporary(bytes: Uint8Array, extension: 'webp' | 'png' | 'jpg') {
  const file = new File(Paths.cache, `${Crypto.randomUUID()}.${extension}`);
  await file.write(bytes);
  return file.uri;
}

export function deleteStickerFile(name: string) {
  const file = new File(stickers, name);
  if (file.exists) file.delete();
}
