// iPhone und Android: Benachrichtigungen für Erinnerungen, direkt auf dem Handy geplant
// (kein Server nötig, funktioniert auch ohne Internet).
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { PlannedNotification } from '@/data/reminder-outputs';

export const notificationsSupported = true;

const CHANNEL = 'erinnerungen';

// Auch anzeigen, wenn die App gerade offen ist
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Erinnerungen',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

/** Fragt (falls nötig) nach der Erlaubnis. true = Benachrichtigungen erlaubt. */
export async function ensureNotificationPermission(): Promise<boolean> {
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Ersetzt alle geplanten Benachrichtigungen dieser App durch den neuen Plan. */
export async function replaceScheduledNotifications(plan: PlannedNotification[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (plan.length === 0) return;
  const current = await Notifications.getPermissionsAsync();
  if (!current.granted) return;
  await ensureChannel();
  for (const n of plan) {
    await Notifications.scheduleNotificationAsync({
      content: { title: n.title, body: n.body, data: { reminderId: n.reminderId } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: CHANNEL },
    });
  }
}
