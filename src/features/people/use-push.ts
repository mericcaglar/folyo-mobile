import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useSession } from '@/features/session/store';
import { api } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';
import { notificationTarget } from './notification-target';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** İzin zaten verildiyse cihazı sunucuya tanıtır; burada izin istenmez. */
export async function registerDevice() {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!Device.isDevice || !projectId) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'Folyo', importance: AndroidImportance.DEFAULT });
  }
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api('/me/devices', { method: 'POST', body: { token, platform: Platform.OS } });
}

function open(response: Notifications.NotificationResponse) {
  const data = response.notification.request.content.data as { type?: string; packId?: string; username?: string; jobId?: string };
  const target = data.type ? notificationTarget({ ...data, type: data.type }) : null;
  if (target) router.push(target);
}

export function usePush() {
  const active = useSession((s) => s.onboarded && s.guest !== null);
  useEffect(() => {
    if (!active) return;
    registerDevice().catch((error) => console.warn('Bildirim kaydı olmadı', error));
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      Notifications.clearLastNotificationResponse();
      open(last);
    }
    const tapped = Notifications.addNotificationResponseReceivedListener(open);
    const received = Notifications.addNotificationReceivedListener(() => queryClient.invalidateQueries({ queryKey: ['notifications'] }));
    return () => {
      tapped.remove();
      received.remove();
    };
  }, [active]);
}
