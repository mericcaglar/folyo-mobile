import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { PickUsername } from '@/features/account/pick-username';
import { useMe } from '@/features/people/api';
import { AvatarStep } from './avatar-step';

const top = <View style={{ height: 44, marginBottom: 14 }} />;

/** Karşılamayı adını seçmeden geçmiş kişi: önce ad, sonra resim. */
export function SetupScreen() {
  const [named, setNamed] = useState(false);
  const close = () => router.back();
  return named ? <AvatarStep top={top} onDone={close} /> : <PickUsername top={top} onDone={() => setNamed(true)} onOffline={close} />;
}

/** Sekmelerde çalışır. Hesap başına bir kez, uygulama her açıldığında yeniden sorar. */
export function useAskName() {
  const { data: me } = useMe();
  const asked = useRef<string | null>(null);
  useEffect(() => {
    if (!me || me.username || asked.current === me.id) return;
    asked.current = me.id;
    router.push('/setup');
  }, [me]);
}
