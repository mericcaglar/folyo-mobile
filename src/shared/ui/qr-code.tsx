import Svg, { Path, Rect } from 'react-native-svg';
import { toQR } from 'toqr';

/** Kameranın okuyabilmesi için çevresinde bu kadar boş kare kalır. */
const QUIET = 2;

export function QrCode({ value, size }: { value: string; size: number }) {
  const cells = toQR(value);
  const side = Math.sqrt(cells.length);
  let d = '';
  cells.forEach((on, i) => {
    if (on) d += `M${(i % side) + QUIET} ${Math.floor(i / side) + QUIET}h1v1h-1z`;
  });
  const box = side + QUIET * 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} accessibilityLabel={value}>
      <Rect width={box} height={box} fill="#FFFFFF" />
      <Path d={d} fill="#0F0F11" />
    </Svg>
  );
}
