import { Group, Image, RoundedRect, rrect, rect, type SkImage } from '@shopify/react-native-skia';

/** `StickerArt`ın tuvaldeki hali. Merkezine göre çizilir; video karesi beyaz çerçeve alır. */
export function StickerImage({ image, framed, size }: { image: SkImage; framed?: boolean; size: number }) {
  if (!framed) return <Image image={image} x={-size / 2} y={-size / 2} width={size} height={size} fit="contain" />;
  const side = size * 0.86;
  const inner = side * 0.912;
  return (
    <Group>
      <RoundedRect x={-side / 2} y={-side / 2} width={side} height={side} r={side * 0.23} color="#FFFFFF" />
      <Group clip={rrect(rect(-inner / 2, -inner / 2, inner, inner), side * 0.19, side * 0.19)}>
        <Image image={image} x={-inner / 2} y={-inner / 2} width={inner} height={inner} fit="cover" />
      </Group>
    </Group>
  );
}
