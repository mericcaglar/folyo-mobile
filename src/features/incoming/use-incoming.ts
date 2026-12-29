import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { startDraft } from '@/features/draft/store';
import { keepUnfinished } from '@/features/editor/unfinished';
import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { toast, toastDone } from '@/shared/ui/toast';
import { type CutPhoto, cutPhoto, takeIncoming, videoLength } from './receive';

export const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Paylaşılanı alır ve keser. Video kırpma ekranına, kimse bulunamayan fotoğraf kesme ekranının "bulamadım" haline gider. */
export function useIncoming() {
  const t = useStrings();
  const [total, setTotal] = useState(0);
  const [cuts, setCuts] = useState<CutPhoto[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    const run = async () => {
      // Yarım sticker taslağa gider ve ekranı kapanır; paylaşım henüz okunmadı, yeni açılan bu ekran okur.
      if (await keepUnfinished()) {
        toastDone(t.draftSaved);
        router.dismissTo('/create');
        if (live) router.push('/incoming');
        return;
      }
      if (!live) return;
      const { photos, video } = await takeIncoming();
      if (video && !photos.length) {
        const duration = await videoLength(video);
        if (live) router.replace({ pathname: '/video', params: { uri: video, duration: String(duration) } });
        return;
      }
      if (!photos.length) throw new Error('Paylaşımda fotoğraf ya da video yok');
      setTotal(photos.length);
      const done: CutPhoto[] = [];
      // Sırayla: on fotoğraf birden kesilirse telefonun belleği yetmez.
      for (const uri of photos) {
        const cut = await cutPhoto(uri).catch(() => null);
        if (!live) return;
        if (cut) done.push(cut);
        setCuts([...done]);
      }
      const found = done.filter((cut) => cut.cutout);
      if (!found.length) {
        if (!done.length) throw new Error('Hiçbir fotoğraf açılamadı');
        haptic.warning();
        startDraft({ photo: done[0].photo });
        router.replace({ pathname: '/cut', params: { failure: done[0].failure } });
        return;
      }
      haptic.cut();
      setCuts(found);
      setReady(true);
    };
    run().catch((error) => {
      console.warn('Paylaşılan alınamadı', error);
      if (!live) return;
      toast(t.incomingFailed);
      leave();
    });
    return () => {
      live = false;
    };
    // Paylaşım bir kez okunur; dil değişse de yeniden okunmaz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { total, cuts, ready };
}
