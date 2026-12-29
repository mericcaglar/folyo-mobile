import type { Layer } from '@/features/editor/layers';
import { filesOf, withFiles } from './saved';

jest.mock('expo-file-system', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@/shared/storage', () => ({ storage: undefined }));

const base = { x: 0, y: 0, scale: 1, rotation: 0, flipped: false };
const layers: Layer[] = [
  { ...base, id: 'a', type: 'photo', uri: 'k/0.webp', width: 1, height: 1, edge: 0 },
  { ...base, id: 'b', type: 'text', text: 'selam', color: '#FFFFFF', font: 0, style: 0 },
];
const cut = { ...layers[0], original: { uri: 'k/ham.jpg', width: 2, height: 2 } } as Layer;
const motion = { frames: ['k/0.webp', 'k/1.webp', 'k/1.webp'], frameMs: 80, sound: 'k/s.m4a' };

it('her dosyayı bir kez sayar', () => {
  expect(filesOf(layers, motion)).toEqual(['k/0.webp', 'k/1.webp', 'k/s.m4a']);
  expect(filesOf(layers, null)).toEqual(['k/0.webp']);
  expect(filesOf([cut], null)).toEqual(['k/0.webp', 'k/ham.jpg']);
});

it('adresleri değiştirir, ilk kare resim katmanıyla aynı kalır', () => {
  const moved = withFiles(layers, motion, (uri) => uri.replace('k/', 'yeni/'));
  expect(moved.layers[0]).toMatchObject({ uri: 'yeni/0.webp' });
  expect(moved.motion?.frames[0]).toBe('yeni/0.webp');
  expect(moved.motion?.sound).toBe('yeni/s.m4a');
  expect(moved.layers[1]).toEqual(layers[1]);
  expect(withFiles([cut], null, (uri) => uri.replace('k/', 'yeni/')).layers[0]).toMatchObject({ uri: 'yeni/0.webp', original: { uri: 'yeni/ham.jpg', width: 2 } });
});
