import { useImage } from '@shopify/react-native-skia';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { useDraft } from '@/features/draft/store';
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
import { useCut } from './use-cut';

/** Sahnenin dışında kalan her şeyin yüksekliği. */
const CHROME = 420;

export function CutScreen() {
  const t = useStrings();
  const { target } = useLocalSearchParams<{ target?: 'layer' }>();
  const source = useDraft((s) => s.photo);
  const photo = useImage(source?.uri ?? null, () => toast(t.photoFailed));
  const cut = useCut(source);
  const [brush, setBrush] = useState(34);
  const [saving, setSaving] = useState(false);

  const screen = useWindowDimensions();
  const width = Math.min(screen.width - gutter * 2, (screen.height - CHROME) * (350 / 372));
  const height = width * (372 / 350);
  const frame = source ? contain(source.width, source.height, width, height) : { x: 0, y: 0, width, height };
  const busy = saving || cut.cutting;
  const drawing = cut.tool === 'auto' ? null : cut.tool;

  const finish = async () => {
    if (!photo) return;
    setSaving(true);
    try {
      const cutout = await exportCut(photo, frame, cut.steps);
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

  return (
    <Screen>
      <TopBar
        left={<IconButton name="close" label={t.close} onPress={() => router.back()} />}
        right={(cut.canUndo || cut.canRedo) && (
          <>
            <IconButton name="undo" label={t.undo} disabled={!cut.canUndo || busy} onPress={cut.undo} />
            <IconButton name="redo" label={t.redo} disabled={!cut.canRedo || busy} onPress={cut.redo} />
          </>
        )}
      />
      <CutStage
        photo={photo} frame={frame} width={width} height={height} steps={cut.steps}
        drawing={drawing} brush={brush} disabled={busy} label={t.cutHints[cut.hint]}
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
        <Button label={t.next} disabled={!cut.canUndo || busy} onPress={finish} />
      </View>
    </Screen>
  );
}
