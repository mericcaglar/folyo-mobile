import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { registerDevice } from '@/features/people/use-push';

/** Anahtar telefonun iznini gösterir. İlk açışta sistem sorusu çıkar; sonrasını yalnız telefonun ayarları değiştirir. */
export function useNotificationSwitch() {
  const [state, setState] = useState({ granted: false, canAsk: true });
  useEffect(() => {
    const read = () =>
      Notifications.getPermissionsAsync().then(
        ({ granted, canAskAgain }) => setState({ granted, canAsk: canAskAgain }),
        (error) => console.warn('Bildirim izni okunamadı', error),
      );
    read();
    const back = AppState.addEventListener('change', (next) => {
      if (next === 'active') read();
    });
    return () => back.remove();
  }, []);

  async function toggle() {
    if (state.granted || !state.canAsk) return Linking.openSettings();
    const { granted, canAskAgain } = await Notifications.requestPermissionsAsync();
    setState({ granted, canAsk: canAskAgain });
    if (granted) registerDevice().catch((error) => console.warn('Bildirim kaydı olmadı', error));
  }
  return { on: state.granted, toggle };
}
