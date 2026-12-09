// Web-Version: Im Browser plant die App keine Benachrichtigungen.
import type { PlannedNotification } from '@/data/reminder-outputs';

export const notificationsSupported = false;

export async function ensureNotificationPermission(): Promise<boolean> {
  return false;
}

export async function replaceScheduledNotifications(_plan: PlannedNotification[]): Promise<void> {}
