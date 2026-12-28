import { exportCharacter } from '@/features/editor/export';
import { newSticker, usePacks } from '@/features/packs/store';
import { characterColor, type CharacterId, type FaceId } from '@/shared/characters';
import { deleteStickerFile } from '@/shared/files';

export const FACE_EMOJI: Record<FaceId, string> = {
  gulen: '😄', kizgin: '😡', asik: '😍', aglayan: '😭', havali: '😎', saskin: '😱',
  uykulu: '😴', kahkaha: '😂', goz: '😉', dil: '😜', hasta: '🤒', normal: '😐',
};

/** Karakterin seçilen suratlarından paket yapar. Bellek dolmasın diye sırayla çizilir. */
export async function makeCharacterPack(
  id: CharacterId, name: string, faces: FaceId[], words: Record<FaceId, string>, onProgress: (done: number) => void,
) {
  const files: string[] = [];
  try {
    for (const face of faces) {
      files.push(await exportCharacter(id, face, words[face]));
      onProgress(files.length);
    }
  } catch (error) {
    files.forEach(deleteStickerFile);
    throw error;
  }
  return usePacks.getState().createPack(name, characterColor(id), files.map((file, i) => newSticker(file, [FACE_EMOJI[faces[i]]])));
}
