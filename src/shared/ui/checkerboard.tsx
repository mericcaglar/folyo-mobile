import { Group, Rect } from '@shopify/react-native-skia';

const CELL = 13;

/** Saydamlığı gösteren dama zemini (Skia içinde). */
export function Checkerboard({ width, height }: { width: number; height: number }) {
  const cells = [];
  for (let row = 0; row * CELL < height; row++) {
    for (let column = row % 2; column * CELL < width; column += 2) {
      cells.push(<Rect key={`${row}-${column}`} x={column * CELL} y={row * CELL} width={CELL} height={CELL} color="#2A2A2E" />);
    }
  }
  return (
    <Group>
      <Rect width={width} height={height} color="#202023" />
      {cells}
    </Group>
  );
}
