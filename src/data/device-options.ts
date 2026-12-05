// Einstellungen, die nur für dieses Gerät gelten (nicht mit dem Server abgeglichen):
// Benachrichtigungen und Kalender-Verknüpfungen.

export type CalendarLink = {
  /** Termin im Handy-Kalender */
  eventId: string;
  calendarId: string;
  /** Fingerabdruck der zuletzt eingetragenen Angaben, damit nur bei Änderungen aktualisiert wird */
  hash: string;
};

export type DeviceOptions = {
  /** Benachrichtigung am Tag der Erinnerung */
  notifyDayOf: boolean;
  /** Benachrichtigung 3 Tage vorher */
  notifyBefore: boolean;
  /** Uhrzeit der Benachrichtigungen, "HH:MM" */
  notifyTime: string;
  /** Kalender für neue Einträge */
  calendarId: string | null;
  /** Erinnerung (id) → Termin im Kalender */
  calendarLinks: Record<string, CalendarLink>;
};

export const DEFAULT_NOTIFY_TIME = '09:00';
export const DAYS_BEFORE = 3;

export const defaultDeviceOptions = (): DeviceOptions => ({
  notifyDayOf: false,
  notifyBefore: false,
  notifyTime: DEFAULT_NOTIFY_TIME,
  calendarId: null,
  calendarLinks: {},
});

export function normalizeDeviceOptions(raw: unknown): DeviceOptions {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const links: Record<string, CalendarLink> = {};
  if (r.calendarLinks && typeof r.calendarLinks === 'object') {
    for (const [id, v] of Object.entries(r.calendarLinks as Record<string, unknown>)) {
      const l = v as Partial<CalendarLink> | null;
      if (l && typeof l.eventId === 'string' && typeof l.calendarId === 'string') {
        links[id] = { eventId: l.eventId, calendarId: l.calendarId, hash: typeof l.hash === 'string' ? l.hash : '' };
      }
    }
  }
  return {
    notifyDayOf: r.notifyDayOf === true,
    notifyBefore: r.notifyBefore === true,
    notifyTime: typeof r.notifyTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.notifyTime) ? r.notifyTime : DEFAULT_NOTIFY_TIME,
    calendarId: typeof r.calendarId === 'string' ? r.calendarId : null,
    calendarLinks: links,
  };
}
