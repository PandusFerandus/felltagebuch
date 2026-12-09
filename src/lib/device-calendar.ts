// Web-Version: Im Browser gibt es keinen Zugriff auf den Handy-Kalender.
// Stattdessen kann man dort eine Kalenderdatei (.ics) herunterladen.
import type { CalendarEventDetails } from '@/data/reminder-outputs';

export type DeviceCalendar = { id: string; title: string; account: string };

export const calendarSupported = false;

export async function writableCalendars(): Promise<DeviceCalendar[] | 'denied'> {
  return 'denied';
}

export async function saveCalendarEvent(_calendarId: string, _eventId: string | null, _e: CalendarEventDetails): Promise<string | null> {
  return null;
}

export async function deleteCalendarEvent(_eventId: string): Promise<void> {}

/** Lädt eine Kalenderdatei im Browser herunter. */
export function downloadIcs(fileName: string, content: string): void {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
