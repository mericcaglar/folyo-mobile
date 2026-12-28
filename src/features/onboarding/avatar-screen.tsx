import { router } from 'expo-router';

import { AvatarStep } from './avatar-step';
import { StepTop } from './progress';

export function AvatarScreen() {
  return <AvatarStep top={<StepTop step={3} />} onDone={() => router.push('/onboarding/notifications')} />;
}
