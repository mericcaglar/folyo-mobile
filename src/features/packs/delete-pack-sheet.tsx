import { router, useLocalSearchParams } from 'expo-router';

import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { Character } from '@/shared/ui/character';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toastDone } from '@/shared/ui/toast';
import { usePacks } from './store';

export function DeletePackSheet() {
  const t = useStrings();
  const { id } = useLocalSearchParams<{ id: string }>();
  const count = usePacks((s) => s.packs.find((p) => p.id === id)?.stickers.length ?? 0);
  return (
    <SheetBody>
      <Character id="kalp" face="aglayan" size={128} style={{ alignSelf: 'center' }} />
      <Title size={26} style={{ textAlign: 'center' }}>{t.deleteTitle}</Title>
      <Body style={{ textAlign: 'center', marginBottom: 10 }}>{t.deleteBody(count)}</Body>
      <Button
        tone="danger"
        label={t.yesDelete}
        onPress={() => {
          haptic.error();
          router.dismissTo('/packs');
          usePacks.getState().deletePack(id);
          toastDone(t.packDeleted);
        }}
      />
      <Button tone="secondary" label={t.cancel} onPress={() => router.back()} />
    </SheetBody>
  );
}
