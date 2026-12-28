import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions, View } from 'react-native';

import { pickPhoto } from '@/features/create/pick-photo';
import { setResult, useDraft } from '@/features/draft/store';
import { copySound } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { colors, gutter } from '@/shared/theme';
import { Body, Button, IconButton, TopBar } from '@/shared/ui/primitives';
import { Screen } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { useEditorAssets } from './assets';
import { exportSticker } from './export';
import { exportAnimated, hasMotion } from './export-animated';
import type { Layer } from './layers';
import { CharacterPicker, LayerPanel, ToolButton } from './panels';
import { Stage } from './stage';
import { characterLayer, photoLayer, useEditor } from './use-editor';

const leave = () => router.push('/leave');

function initialLayers(): Layer[] {
  const { cutout, character } = useDraft.getState();
  if (cutout) return [photoLayer(cutout)];
  return character ? [characterLayer(character, 2)] : [];
}

export function EditorScreen() {
  const t = useStrings();
  const screen = useWindowDimensions();
  const editor = useEditor(initialLayers);
  const { fonts, images } = useEditorAssets(editor.layers, () => toast(t.photoFailed));
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Yalnız videoda; kareler tek tek çizilir. */
  const [progress, setProgress] = useState<number | null>(null);
  const { addPhoto } = editor;
  const [used, setUsed] = useState(() => useDraft.getState().cutout);

  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        leave();
        return true;
      });
      return () => back.remove();
    }, []),
  );

  // Kesme ekranından yeni bir fotoğrafla dönüldüyse katman olarak eklenir.
  useFocusEffect(() => {
    const { cutout } = useDraft.getState();
    if (!cutout || cutout === used) return;
    setUsed(cutout);
    addPhoto(cutout);
  });

  const addFromGallery = async () => {
    try {
      const photo = await pickPhoto();
      if (!photo) return;
      useDraft.setState({ photo });
      router.push({ pathname: '/cut', params: { target: 'layer' } });
    } catch {
      toast(t.photoFailed);
    }
  };

  const finish = async () => {
    if (!fonts) return;
    setSaving(true);
    try {
      const layers = editor.layers.filter((l) => l.type !== 'text' || l.text);
      const { motion } = useDraft.getState();
      if (hasMotion(layers, motion)) {
        const file = await exportAnimated(layers, fonts, images, motion, (share) => setProgress(Math.round(share * 100)));
        setResult(file, { animated: true, sound: motion.sound ? copySound(motion.sound) : undefined });
      } else {
        setResult(await exportSticker(layers, fonts, images));
      }
      router.push('/pack/choose');
    } catch (error) {
      console.warn('Sticker kaydedilemedi', error);
      haptic.error();
      toast(t.saveFailed);
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  const width = Math.min(screen.width - gutter * 2, (screen.height - 400) * (350 / 372));
  const drawable = editor.layers.some((l) => l.type !== 'text' || l.text);

  return (
    <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === 'android'} style={{ flex: 1 }}>
      <Screen>
        <TopBar
          left={<IconButton name="back" label={t.back} onPress={leave} />}
          middle={(
            <>
              <IconButton name="undo" label={t.undo} disabled={!editor.canUndo} onPress={editor.undo} />
              <IconButton name="redo" label={t.redo} disabled={!editor.canRedo} onPress={editor.redo} />
            </>
          )}
          right={<Button label={progress === null ? t.done : `%${progress}`} disabled={!fonts || !drawable || saving} onPress={finish} style={{ minHeight: 44 }} />}
        />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ gap: 14, paddingVertical: 14 }}>
          {fonts && (
            <Stage
              width={width} layers={editor.layers} selected={editor.selected} fonts={fonts} images={images}
              onSelect={(id) => {
                setPicking(false);
                editor.select(id);
              }}
              onPlace={editor.place} onRemove={editor.remove}
            />
          )}
          {picking ? (
            <CharacterPicker
              onPick={(id) => {
                setPicking(false);
                editor.addCharacter(id);
              }}
            />
          ) : editor.selected ? (
            <LayerPanel layer={editor.selected} editor={editor} />
          ) : (
            <Body style={{ textAlign: 'center' }}>{t.editorHint}</Body>
          )}
        </ScrollView>
        <View style={{ flexDirection: 'row', borderRadius: 26, backgroundColor: colors.surface, padding: 4 }}>
          <ToolButton icon="text" label={t.addText} onPress={() => editor.addText(t.newText)} />
          <ToolButton icon="face" label={t.addCharacter} onPress={() => setPicking(!picking)} />
          <ToolButton icon="photo" label={t.addPhoto} onPress={addFromGallery} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
