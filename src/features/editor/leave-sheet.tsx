import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { forgetDraft, saveDraft } from '@/features/draft/saved';
import { startDraft, useDraft } from '@/features/draft/store';
import { writeTemporary } from '@/shared/files';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toast, toastDone } from '@/shared/ui/toast';
import { drawPreview } from './unfinished';

export function LeaveSheet() {
  const t = useStrings();
  const [preview, setPreview] = useState<{ bytes: Uint8Array; uri: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    drawPreview(useDraft.getState().layers ?? [])
      .then(async (bytes) => bytes && { bytes, uri: await writeTemporary(bytes, 'webp') })
      .then((next) => live && setPreview(next), (error) => console.warn('Taslak resmi çizilemedi', error));
    return () => {
      live = false;
    };
  }, []);

  const close = () => {
    startDraft();
    router.dismissTo('/create');
  };

  async function keep() {
    const { layers, motion, savedId } = useDraft.getState();
    if (!layers || !preview) return;
    setBusy(true);
    try {
      await saveDraft(layers, motion, preview.bytes, savedId);
      haptic.success();
      close();
      toastDone(t.draftSaved);
    } catch (error) {
      console.warn('Taslak kaydedilemedi', error);
      toast(t.saveFailed);
      setBusy(false);
    }
  }

  function discard() {
    const { savedId } = useDraft.getState();
    if (savedId) forgetDraft(savedId);
    close();
  }

  return (
    <SheetBody>
      <View style={{ height: 136, alignItems: 'center' }}>
        {preview && <Image source={{ uri: preview.uri }} contentFit="contain" transition={160} style={{ width: 136, height: 136 }} />}
      </View>
      <Title size={27} style={{ textAlign: 'center' }}>{t.leaveTitle}</Title>
      <Body style={{ textAlign: 'center', marginBottom: 10 }}>{t.leaveDraftBody}</Body>
      <Button label={t.saveDraft} disabled={busy || !preview} onPress={keep} />
      <Button tone="danger" label={t.leaveConfirm} disabled={busy} onPress={discard} />
      <Button tone="plain" label={t.keepEditing} disabled={busy} onPress={() => router.back()} />
    </SheetBody>
  );
}
