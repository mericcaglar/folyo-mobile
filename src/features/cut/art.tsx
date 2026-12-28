import { ColorMatrix, drawAsImage, Group, Image, ImageFormat, Morphology, Paint, Path, type SkImage } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';

import { writeTemporary } from '@/shared/files';
import type { LocalImage } from '@/features/draft/store';
import { activeSteps, type Bounds, type CutStep, type Stroke, visibleBounds } from './mask';

const TO_WHITE = [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0];

type Live = { path: SharedValue<string>; kind: Stroke['kind']; size: number };

function StrokePath({ path, kind, size }: { path: string | SharedValue<string>; kind: Stroke['kind']; size: number }) {
  if (kind === 'lasso') return <Path path={path} color="white" />;
  return (
    <Path
      path={path} style="stroke" strokeWidth={size} strokeCap="round" strokeJoin="round" color="white"
      blendMode={kind === 'erase' ? 'clear' : 'srcOver'}
    />
  );
}

/** Fotoğrafın yalnız maskenin içinde kalan kısmı. */
export function CutArt({ photo, frame, steps, live }: { photo: SkImage; frame: Bounds; steps: CutStep[]; live?: Live }) {
  return (
    <Group layer>
      <Image image={photo} {...frame} fit="fill" />
      <Group layer={<Paint blendMode="dstIn" />}>
        {activeSteps(steps).map((step, i) =>
          step.kind === 'auto'
            ? <Image key={i} image={step.mask} {...frame} fit="fill" />
            : <StrokePath key={i} {...step} />,
        )}
        {live && live.kind !== 'lasso' && <StrokePath {...live} />}
      </Group>
    </Group>
  );
}

export function CutOutline(props: Parameters<typeof CutArt>[0]) {
  return (
    <Group layer={<Paint><ColorMatrix matrix={TO_WHITE} /><Morphology operator="dilate" radius={4} /></Paint>}>
      <CutArt {...props} />
    </Group>
  );
}

const PROBE = 160;
const MAX_OUTPUT = 1024;

/** Kesimi görünen alana kırpıp PNG yazar. Maske boşsa null. */
export async function exportCut(photo: SkImage, frame: Bounds, steps: CutStep[]): Promise<LocalImage | null> {
  const local = { ...frame, x: 0, y: 0 };
  const art = (k: number, dx: number, dy: number) => (
    <Group transform={[{ scale: k }, { translateX: -dx - frame.x }, { translateY: -dy - frame.y }]}>
      <CutArt photo={photo} frame={frame} steps={steps} />
    </Group>
  );
  const probeScale = PROBE / Math.max(local.width, local.height);
  const probeSize = { width: Math.ceil(local.width * probeScale), height: Math.ceil(local.height * probeScale) };
  const probe = await drawAsImage(art(probeScale, 0, 0), probeSize);
  const pixels = probe?.makeNonTextureImage()?.readPixels();
  if (!pixels) throw new Error('Cut could not be read');
  const found = visibleBounds(pixels, probeSize.width, probeSize.height);
  if (!found) return null;

  const pad = 1;
  const x = Math.max(0, found.x - pad) / probeScale;
  const y = Math.max(0, found.y - pad) / probeScale;
  const width = Math.min(local.width - x, (found.width + pad * 2) / probeScale);
  const height = Math.min(local.height - y, (found.height + pad * 2) / probeScale);
  const k = Math.min(photo.width() / frame.width, MAX_OUTPUT / Math.max(width, height));
  const size = { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
  const image = (await drawAsImage(art(k, x, y), size))?.makeNonTextureImage();
  if (!image) throw new Error('Cut could not be drawn');
  return { uri: await writeTemporary(image.encodeToBytes(ImageFormat.PNG, 100), 'png'), ...size };
}
