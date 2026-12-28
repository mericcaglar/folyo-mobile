import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { PickUsername } from '@/features/account/pick-username';
import { useMe } from '@/features/people/api';
import { colors } from '@/shared/theme';
import { Screen } from '@/shared/ui/screen';
import { StepTop } from './progress';

const PATIENCE = 4000;

/** Herkese gösterilir; adı olan (silip yükleyen) kendi adını yazılı bulur ve onaylar. */
export function UsernameScreen() {
  const { data: me, isError } = useMe();
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), PATIENCE);
    return () => clearTimeout(timer);
  }, []);
  const top = <StepTop step={2} />;
  if (!me && !isError && !waited) return <Screen>{top}<ActivityIndicator color={colors.textSecondary} style={{ flex: 1 }} /></Screen>;
  // Resim adı olana konur; internet yokken ikisi de sonraki açılışta sorulur.
  return <PickUsername top={top} onDone={() => router.push('/onboarding/avatar')} onOffline={() => router.push('/onboarding/notifications')} />;
}
