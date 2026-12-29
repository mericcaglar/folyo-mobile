import { useImage } from '@shopify/react-native-skia';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { pickPhoto } from '@/features/create/pick-photo';
import { useDraft } from '@/features/draft/store';
import { useUnfinished } from '@/features/editor/unfinished';
import { photoLayer } from '@/features/editor/use-editor';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { Button, IconButton, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { exportCut } from './art';
import { CutStage } from './cut-stage';
import { BrushSize, CutToolbar } from './cut-toolbar';
import { contain } from './mask';
import { NotFound } from './not-found';
import { type CutFailure, useCut } from './use-cut';

/** Sahnenin dışında kalan her şeyin yüksekliği. */
const CHROME = 360;

export function CutScreen() {
  const t = useStrings();
  const { target, failure } = useLocalSearchParams<{ target?: 'layer'; failure?: CutFailure }>();
  const source = useDraft((s) => s.photo);
  const photo = useImage(source?.uri ?? null, () => toast(t.photoFailed));
  const cut = useCut(source, failure);
  const [brush, setBrush] = useState(34);
  const [saving, setSaving] = useState(false);

  const screen = useWindowDimensions();
  const width = Math.min(screen.width - gutter * 2, (screen.height - CHROME) * (350 / 372));
  const height = width * (372 / 350);
  const frame = source ? contain(source.width, source.height, width, height) : { x: 0, y: 0, width, height };
  const busy = saving || cut.cutting;
  const drawing = cut.tool === 'auto' ? null : cut.tool;

  // Editörden gelindiyse yarım iş editöründür; bu ekran onun üstünde durur.
  const { steps: done } = cut;
  const { x: left, y: top, width: wide, height: tall } = frame;
  useUnfinished(useCallback(async () => {
    if (!photo || !done.length) return [];
    const cutout = await exportCut(photo, { x: left, y: top, width: wide, height: tall }, done);
    return cutout ? [photoLayer(cutout, source)] : [];
  }, [photo, done, source, left, top, wide, tall]), !target);

  const finish = async (steps = cut.steps) => {
    if (!photo) return;
    setSaving(true);
    try {
      const cutout = await exportCut(photo, frame, steps);
      if (!cutout) {
        haptic.warning();
        toast(t.cutHints.lasso);
        return;
      }
      useDraft.setState({ cutout });
      if (target === 'layer') router.back();
      else router.replace('/editor');
    } catch {
      haptic.error();
      toast(t.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  /** Fotoğrafın tamamı kesilmiş sayılır. */
  const keepWhole = () => {
    const { x, y, width: w, height: h } = frame;
    return finish([{ kind: 'lasso', path: `M${x} ${y}h${w}v${h}h${-w}Z`, size: 1 }]);
  };
  const pickOther = async () => {
    try {
      const next = await pickPhoto();
      if (!next) return;
      cut.reset();
      useDraft.setState({ photo: next });
    } catch {
      toast(t.photoFailed);
    }
  };

  if (cut.hint === 'notFound') {
    return <NotFound busy={saving || !photo} onBack={() => router.back()} onPick={pickOther} onDraw={() => cut.choose('lasso')} onKeep={keepWhole} />;
  }

  return (
    <Screen>
      <TopBar
        left={<IconButton name="close" label={t.close} onPress={() => router.back()} />}
        middle={(
          <>
            <IconButton name="undo" label={t.undo} disabled={!cut.canUndo || busy} onPress={cut.undo} />
            <IconButton name="redo" label={t.redo} disabled={!cut.canRedo || busy} onPress={cut.redo} />
          </>
        )}
        right={<Button label={t.next} disabled={!cut.canUndo || busy} onPress={() => finish()} style={styles.next} />}
      />
      <CutStage
        photo={photo} frame={frame} width={width} height={height} steps={cut.steps} ghost={cut.ghost}
        drawing={drawing} brush={brush} disabled={busy} label={t.cutHints[cut.hint]}
        onPress={(x, y) => cut.press((x - frame.x) / frame.width, (y - frame.y) / frame.height)}
        onRelease={cut.release}
        onHold={(x, y) => cut.autoCut((x - frame.x) / frame.width, (y - frame.y) / frame.height)}
        onStroke={cut.addStroke}
      />
      <Text accessibilityLiveRegion="polite" style={{ color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: '600', textAlign: 'center', marginTop: 14 }}>
        {t.cutHints[cut.hint]}
      </Text>
      <View style={{ marginTop: 'auto', gap: 12 }}>
        {(drawing === 'erase' || drawing === 'restore') && <BrushSize value={brush} onChange={setBrush} />}
        {cut.started ? (
          <CutToolbar
            value={cut.tool} hasCut={cut.canUndo} disabled={busy}
            onChange={(tool) => (tool === 'auto' ? cut.autoCut(0.5, 0.5) : cut.choose(tool))}
          />
        ) : (
          <Button tone="secondary" icon="lasso" label={t.markMyself} onPress={() => cut.choose('lasso')} />
        )}
      </View>
    </Screen>
  );
}

const styles = { next: { minHeight: 44, paddingHorizontal: 20 } } as const;
