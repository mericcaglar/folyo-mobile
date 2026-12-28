import { router } from 'expo-router';
import { View } from 'react-native';

import { useStrings } from '@/shared/i18n';
import { colors } from '@/shared/theme';
import { IconButton } from '@/shared/ui/primitives';
import { useUnreadCount } from './api';

export function BellButton() {
  const t = useStrings();
  const unread = useUnreadCount().data?.count ?? 0;
  return (
    <View>
      <IconButton name="bell" label={unread ? t.unreadNotifications(unread) : t.notifications} onPress={() => router.push('/notifications')} />
      {unread > 0 && <View pointerEvents="none" style={{ position: 'absolute', right: 0, top: 0, width: 13, height: 13, borderRadius: 7, backgroundColor: '#FF3B5C', borderWidth: 2, borderColor: colors.background }} />}
    </View>
  );
}
