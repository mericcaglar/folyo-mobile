import { Image } from 'expo-image';
import { Image as Assets, type ImageRequireSource } from 'react-native';

import { FOILS } from './foils';

/**
 * Poşet resimlerini açılışta hazırlar. Uygulamanın içindeki resimler de internetten inenlerle aynı sırayı bekler;
 * yavaş ağda önce hazırlanmazlarsa sahne poşetsiz kalır.
 */
export function warmFoils() {
  const foils = Object.values(FOILS);
  const prepare = (files: ImageRequireSource[], where: 'memory-disk' | 'disk') =>
    Image.prefetch(files.map((file) => Assets.resolveAssetSource(file)?.uri).filter((uri) => uri !== undefined), where);
  // Sahne gövde ve şeritten kurulur; onlar bellekte durur, ilk karede yerindedir.
  prepare(foils.flatMap(({ body, strip }) => [body, strip]), 'memory-disk')
    .then(() => prepare([...foils.flatMap(({ whole, mirror }) => [whole, mirror]), require('@/assets/poset/golge.webp')], 'disk'))
    // Olmazsa resimler sırası gelince yine yüklenir.
    .catch((error) => console.warn('Poşetler hazırlanamadı', error));
}
