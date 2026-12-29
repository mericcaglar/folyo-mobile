import type { FaceId } from '@/shared/characters';
import type { Mood } from './api';

/** Duygu kartındaki sıra. Hepsinde aynı kedi durur, yalnız suratı değişir. */
export const MOODS = [
  { id: 'fine', value: 'iyiyim', color: '#3D7BFF', face: 'gulen' },
  { id: 'laughing', value: 'koptum', color: '#FF8A2B', face: 'kahkaha' },
  { id: 'cool', value: 'havali', color: '#FF5C9A', face: 'havali' },
  { id: 'love', value: 'asik', color: '#FF3B5C', face: 'asik' },
  { id: 'sleepy', value: 'uykum_var', color: '#7A5CFF', face: 'uykulu' },
  { id: 'done', value: 'bittim', color: '#22B8D8', face: 'aglayan' },
  { id: 'angry', value: 'sinirliyim', color: '#EE2F3E', face: 'kizgin' },
] as const satisfies readonly { id: string; value: Mood; color: string; face: FaceId }[];
