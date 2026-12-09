// iPhone und Android: Termine direkt in einen Kalender auf dem Handy eintragen
// (iCloud, Google, Outlook … – alles, was auf dem Handy eingerichtet ist).
import * as Calendar from 'expo-calendar/legacy';
import { Platform } from 'react-native';

import { fromDateKey } from '@/data/dates';
import type { CalendarEventDetails } from '@/data/reminder-outputs';

export type DeviceCalendar = { id: string; title: string; account: string };

export const calendarSupported = true;

/** Kalender, in die man schreiben darf. Fragt vorher nach der Erlaubnis. */
export async function writableCalendars(): Promise<DeviceCalendar[] | 'denied'> {
  const perm = await Calendar.requestCalendarPermissionsAsync();
  if (!perm.granted) return 'denied';
  const all = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  return all
    .filter((c) => c.allowsModifications)
    .map((c) => ({ id: c.id, title: c.title, account: c.source?.name ?? '' }))
    .sort((a, b) => a.account.localeCompare(b.account, 'de') || a.title.localeCompare(b.title, 'de'));
}

const frequencies = {
  weekly: Calendar.Frequency.WEEKLY,
  monthly: Calendar.Frequency.MONTHLY,
  yearly: Calendar.Frequency.YEARLY,
} as const;

function toDetails(e: CalendarEventDetails): Partial<Calendar.Event> {
  const start = fromDateKey(e.startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + (Platform.OS === 'android' ? 1 : 0));
  return {
    title: e.title,
    notes: e.notes,
    allDay: true,
    startDate: start,
    endDate: end,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    recurrenceRule: e.recurrence ? { frequency: frequencies[e.recurrence.frequency], interval: e.recurrence.interval } : null,
  };
}

/**
 * Legt einen Termin an oder aktualisiert ihn. Gibt die Termin-Kennung zurück,
 * oder null, wenn der Termin im Kalender inzwischen gelöscht wurde.
 */
export async function saveCalendarEvent(calendarId: string, eventId: string | null, e: CalendarEventDetails): Promise<string | null> {
  const details = toDetails(e);
  if (eventId) {
    const existing = await Calendar.getEventAsync(eventId).catch(() => null);
    if (!existing) return null;
    await Calendar.updateEventAsync(eventId, details, { futureEvents: true });
    return eventId;
  }
  return Calendar.createEventAsync(calendarId, details);
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  try {
    await Calendar.deleteEventAsync(eventId, { futureEvents: true });
  } catch {
    // schon gelöscht – nichts zu tun
  }
}

export function downloadIcs(_fileName: string, _content: string): void {}
