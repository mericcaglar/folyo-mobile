import { router } from 'expo-router';
import { View } from 'react-native';

import { PickUsername } from '@/features/account/pick-username';
import { Progress } from './progress';

const next = () => router.push('/onboarding/notifications');

export function UsernameScreen() {
  return (
    <PickUsername
      top={<View style={{ height: 44, marginBottom: 14, flexDirection: 'row', alignItems: 'center' }}><Progress step={2} /></View>}
      onDone={next} onOffline={next}
    />
  );
}
