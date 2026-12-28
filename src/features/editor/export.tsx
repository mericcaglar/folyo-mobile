import { drawAsImage, Group, ImageFormat } from '@shopify/react-native-skia';

import type { CharacterId, FaceId } from '@/shared/characters';
import { writeSticker } from '@/shared/files';
import { LayerArt, layerSize, OUTLINE } from './art';
import { loadFonts, loadImages, type Fonts, type Images } from './assets';
import { STAGE, unionBounds, type Layer } from './layers';

/** WhatsApp sticker kuralı: 512 x 512, saydam WebP, en çok 100 KB, kenarda 16 px boşluk. */
const SIDE = 512;
const MARGIN = 16;
const MAX_BYTES = 100 * 1024;
const QUALITIES = [90, 75, 60, 45, 30, 15];

/** Sticker'ı kalıcı klasöre yazar, dosya adını döner. */
export async function exportSticker(layers: Layer[], fonts: Fonts, images: Images) {
  const box = unionBounds(layers.map((l) => ({ ...l, ...layerSize(l, fonts) })), OUTLINE + 1);
  const k = (SIDE - MARGIN * 2) / Math.max(box.width, box.height);
  const x = SIDE / 2 - (box.x + box.width / 2) * k;
  const y = SIDE / 2 - (box.y + box.height / 2) * k;
  const drawn = await drawAsImage(
    <Group transform={[{ translateX: x }, { translateY: y }, { scale: k }]}>
      {layers.map((layer) => (
        <Group key={layer.id} transform={[{ translateX: layer.x }, { translateY: layer.y }, { rotate: layer.rotation }, { scale: layer.scale }]}>
          <LayerArt layer={layer} fonts={fonts} images={images} />
        </Group>
      ))}
    </Group>,
    { width: SIDE, height: SIDE },
  );
  const image = drawn?.makeNonTextureImage();
  if (!image) throw new Error('Sticker could not be drawn');
  for (const quality of QUALITIES) {
    const bytes = image.encodeToBytes(ImageFormat.WEBP, quality);
    if (bytes.length > 0 && bytes.length <= MAX_BYTES) return writeSticker(bytes, 'webp');
  }
  throw new Error('Sticker could not fit in 100 KB');
}

/** Yeni pakete bizden gelen hazır sticker'lar. */
export async function exportCharacter(character: CharacterId, face: FaceId) {
  const layer: Layer = {
    id: character, type: 'character', character, face, x: STAGE.width / 2, y: STAGE.height / 2, scale: 1, rotation: 0, flipped: false,
  };
  const [fonts, images] = await Promise.all([loadFonts(), loadImages([layer])]);
  return exportSticker([layer], fonts, images);
}
