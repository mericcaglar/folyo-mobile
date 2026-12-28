import * as Haptics from 'expo-haptics';

import { useSettings } from './settings';

const run = (play: () => Promise<void>) => {
  if (useSettings.getState().haptics) play().catch(() => {});
};

/** Titreşim haritası. Ayarlardan kapalıysa hiçbiri çalışmaz. */
export const haptic = {
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  select: () => run(() => Haptics.selectionAsync()),
  toggle: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)),
  cut: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  land: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
