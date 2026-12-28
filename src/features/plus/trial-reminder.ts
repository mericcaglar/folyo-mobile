import * as Notifications from 'expo-notifications';

const ID = 'trial-end';
const DAY = 86_400_000;
/** Ödemeden kaç gün önce haber verilir. */
export const REMIND_BEFORE = 2;

/** Söz verilen hatırlatma telefonda kurulur; izin yoksa burada istenir. */
export async function remindBeforeTrialEnds(days: number, title: string, body: string) {
  if (days <= REMIND_BEFORE) return;
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return;
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title, body, data: { type: 'trial_ending' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + (days - REMIND_BEFORE) * DAY) },
  });
}

export const cancelTrialReminder = () => Notifications.cancelScheduledNotificationAsync(ID);
