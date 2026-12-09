// Was aus Erinnerungen nach außen geht: Kalender-Termine, Kalenderdatei (.ics) und Benachrichtigungen.
// Alles hier ist reine Rechnung ohne Handy-Funktionen, damit es sich testen lässt.

import { addDays, formatGermanDate, fromDateKey } from './dates';
import { DAYS_BEFORE, type DeviceOptions } from './device-options';
import { occurrencesBetween, reminderTitle, type Reminder } from './reminders';
import type { DateKey } from './types';

// --- Kalender ---------------------------------------------------------------

export type CalendarEventDetails = {
  title: string;
  notes: string;
  /** erster Termin, ganztägig */
  startDate: DateKey;
  recurrence: { frequency: 'weekly' | 'monthly' | 'yearly'; interval: number } | null;
};

/** Termin für den Handy-Kalender: ganztägig am ersten Termin, mit Wiederholung */
export function calendarEventFor(r: Reminder, dogName: string): CalendarEventDetails {
  const note = r.note.trim();
  return {
    title: `${reminderTitle(r)} (${dogName})`,
    notes: [note, 'Eingetragen von Felltagebuch'].filter(Boolean).join('\n'),
    startDate: r.startDate,
    recurrence:
      r.unit === 'once'
        ? null
        : { frequency: r.unit === 'week' ? 'weekly' : r.unit === 'month' ? 'monthly' : 'yearly', interval: Math.max(1, r.every) },
  };
}

/** Fingerabdruck, um zu erkennen, ob ein Kalendertermin aktualisiert werden muss */
export const eventHash = (e: CalendarEventDetails) => JSON.stringify(e);

const icsEscape = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsDate = (k: DateKey) => k.replace(/-/g, '');

/** Kalenderdatei (.ics), die Apple-, Google- und Outlook-Kalender importieren können */
export function buildIcs(items: { reminder: Reminder; dogName: string }[], stamp: Date): string {
  const dtstamp = stamp.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Felltagebuch//DE', 'CALSCALE:GREGORIAN'];
  for (const { reminder, dogName } of items) {
    const e = calendarEventFor(reminder, dogName);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${reminder.id}@felltagebuch`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${icsDate(e.startDate)}`,
      `DTEND;VALUE=DATE:${icsDate(addDays(e.startDate, 1))}`,
      `SUMMARY:${icsEscape(e.title)}`,
      `DESCRIPTION:${icsEscape(e.notes)}`,
    );
    if (e.recurrence) lines.push(`RRULE:FREQ=${e.recurrence.frequency.toUpperCase()};INTERVAL=${e.recurrence.interval}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

// --- Benachrichtigungen -----------------------------------------------------

export type PlannedNotification = { at: Date; title: string; body: string; reminderId: string };

/** So weit im Voraus werden Benachrichtigungen geplant (beim Öffnen der App wird neu geplant). */
export const PLAN_DAYS = 120;
/** iOS erlaubt nur eine begrenzte Zahl geplanter Benachrichtigungen. */
export const MAX_NOTIFICATIONS = 60;

/** Liegt eine Uhrzeit "HH:MM" am Tag `day`, als lokale Zeit */
export function atTime(day: DateKey, time: string): Date {
  const d = fromDateKey(day);
  const [h, m] = time.split(':').map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0);
}

/**
 * Plant die Benachrichtigungen: am Tag der Erinnerung und/oder 3 Tage vorher, zur gewählten Uhrzeit.
 * Erledigte Termine und Zeitpunkte in der Vergangenheit werden übersprungen.
 */
export function planNotifications(
  reminders: Reminder[],
  dogNames: Record<string, string>,
  options: Pick<DeviceOptions, 'notifyDayOf' | 'notifyBefore' | 'notifyTime'>,
  now: Date,
  today: DateKey,
): PlannedNotification[] {
  if (!options.notifyDayOf && !options.notifyBefore) return [];
  const out: PlannedNotification[] = [];
  const until = addDays(today, PLAN_DAYS);
  for (const r of reminders) {
    if (r.deleted || !(r.dogId in dogNames)) continue;
    const title = reminderTitle(r);
    const dog = dogNames[r.dogId];
    const detail = r.note.trim() ? ` · ${r.note.trim()}` : '';
    for (const day of occurrencesBetween(r, today, until)) {
      if (r.done.includes(day)) continue;
      if (options.notifyDayOf) {
        out.push({ at: atTime(day, options.notifyTime), title: `Heute fällig: ${title}`, body: `${dog}${detail}`, reminderId: r.id });
      }
      if (options.notifyBefore) {
        out.push({
          at: atTime(addDays(day, -DAYS_BEFORE), options.notifyTime),
          title: `In ${DAYS_BEFORE} Tagen: ${title}`,
          body: `${dog} · am ${formatGermanDate(day)}${detail}`,
          reminderId: r.id,
        });
      }
    }
  }
  return out
    .filter((n) => n.at.getTime() > now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_NOTIFICATIONS);
}
