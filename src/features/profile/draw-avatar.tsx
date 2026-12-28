import { drawAsImage, Fill, Image, ImageFormat, Skia } from '@shopify/react-native-skia';

import { exportCharacter } from '@/features/editor/export';
import { characterColor, type CharacterId } from '@/shared/characters';
import { deleteStickerFile, stickerFile, writeTemporary } from '@/shared/files';

const SIDE = 512;
/** Dışa aktarılan karakterin çevresinde boşluk var; eksi değer onu seçim ekranındaki boya getirir. */
const INSET = -20;

/** Seçilen karakteri kendi renginin üstüne çizer; sunucuya fotoğraf gibi gider. */
export async function drawAvatar(id: CharacterId) {
  const file = await exportCharacter(id, 'gulen');
  try {
    const art = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(await stickerFile(file).bytes()));
    const image = art && (await drawAsImage(
      <>
        <Fill color={characterColor(id)} />
        <Image image={art} x={INSET} y={INSET} width={SIDE - INSET * 2} height={SIDE - INSET * 2} fit="contain" />
      </>,
      { width: SIDE, height: SIDE },
    ))?.makeNonTextureImage();
    if (!image) throw new Error('Avatar could not be drawn');
    return await writeTemporary(image.encodeToBytes(ImageFormat.JPEG, 90), 'jpg');
  } finally {
    deleteStickerFile(file);
  }
}
