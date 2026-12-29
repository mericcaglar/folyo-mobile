import { useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { haptic } from '@/shared/haptics';
import { useStrings } from '@/shared/i18n';
import { colors } from '@/shared/theme';
import { Button } from '@/shared/ui/primitives';
import { toast } from '@/shared/ui/toast';
import { follow, useMe } from './api';

const SECOND_BEAT = 110;

export function FollowButton({ username, following, style }: { username: string; following: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useStrings();
  const { data: me } = useMe();
  // İstek sürerken düğme yeni halini gösterir; hata olursa eskisine döner.
  const [pending, setPending] = useState<boolean | null>(null);
  const on = pending ?? following;
  if (me?.username === username) return null;

  async function toggle() {
    if (pending !== null) return;
    setPending(!following);
    // Kalp atışı: ilk vuruş düğmenin kendisinden gelir.
    if (!following) setTimeout(haptic.cut, SECOND_BEAT);
    try {
      await follow(username, !following);
    } catch {
      toast(t.actionFailed);
    } finally {
      setPending(null);
    }
  }
  return (
    <Button
      label={on ? t.followingNow : t.follow} onPress={toggle} style={[{ minHeight: 44, paddingHorizontal: 20 }, style]}
      background={on ? colors.surface3 : colors.text} color={on ? colors.text : colors.background}
    />
  );
}
