import type { SkImage } from '@shopify/react-native-skia';

export type Stroke = { kind: 'lasso' | 'erase' | 'restore'; path: string; size: number };
export type CutStep = { kind: 'auto'; mask: SkImage } | Stroke;
export type Bounds = { x: number; y: number; width: number; height: number };

/** Otomatik kesim ve kement maskeyi baştan kurar; öncesindeki adımların etkisi kalmaz. */
export function activeSteps(steps: CutStep[]) {
  let start = 0;
  steps.forEach((step, i) => {
    if (step.kind === 'auto' || step.kind === 'lasso') start = i;
  });
  return steps.slice(start);
}

/** RGBA piksellerde görünür alanın sınırı; hiçbir şey görünmüyorsa null. */
export function visibleBounds(pixels: ArrayLike<number>, width: number, height: number, threshold = 24): Bounds | null {
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] <= threshold) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** Bir kutuyu oranını bozmadan alana sığdırıp ortalar. */
export function contain(width: number, height: number, boxWidth: number, boxHeight: number): Bounds {
  const k = Math.min(boxWidth / width, boxHeight / height);
  return { x: (boxWidth - width * k) / 2, y: (boxHeight - height * k) / 2, width: width * k, height: height * k };
}
