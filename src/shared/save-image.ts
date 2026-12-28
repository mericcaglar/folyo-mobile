import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

async function add(uri: string) {
  const { Asset, requestPermissionsAsync } = await import('expo-media-library');
  if (!(await requestPermissionsAsync(true, [])).granted) return false;
  await Asset.create(uri);
  return true;
}

/** Videoyu galeriye koyar; izin verilmediyse false. */
export const saveVideoToPhotos = add;

/** Resmi PNG olarak galeriye koyar; izin verilmediyse false. */
export async function saveToPhotos(uri: string) {
  const rendered = await ImageManipulator.manipulate(uri).renderAsync();
  const png = await rendered.saveAsync({ format: SaveFormat.PNG });
  return add(png.uri);
}
