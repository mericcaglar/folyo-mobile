import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Resmi PNG olarak galeriye koyar; izin verilmediyse false. */
export async function saveToPhotos(uri: string) {
  const { Asset, requestPermissionsAsync } = await import('expo-media-library');
  if (!(await requestPermissionsAsync(true, [])).granted) return false;
  const rendered = await ImageManipulator.manipulate(uri).renderAsync();
  const png = await rendered.saveAsync({ format: SaveFormat.PNG });
  await Asset.create(png.uri);
  return true;
}
