import { describe, expect, it } from '@jest/globals';

import { defaultDeviceOptions, normalizeDeviceOptions } from '../device-options';
import { atTime, buildIcs, calendarEventFor, MAX_NOTIFICATIONS, planNotifications } from '../reminder-outputs';
import { normalizeReminder, type Reminder } from '../reminders';

const rem = (over: Partial<Reminder>): Reminder =>
  normalizeReminder({ id: 'r1', dogId: 'd1', kind: 'vaccination', unit: 'year', every: 1, startDate: '2026-12-10', ...over });
const dogs = { d1: 'Panda' };

describe('Kalender', () => {
  it('macht aus einer Erinnerung einen ganztägigen Termin mit Wiederholung', () => {
    expect(calendarEventFor(rem({ note: 'Tollwut' }), 'Panda')).toEqual({
      title: 'Impfung (Panda)',
      notes: 'Tollwut\nEingetragen von Felltagebuch',
      startDate: '2026-12-10',
      recurrence: { frequency: 'yearly', interval: 1 },
    });
    expect(calendarEventFor(rem({ unit: 'month', every: 3 }), 'Panda').recurrence).toEqual({ frequency: 'monthly', interval: 3 });
    expect(calendarEventFor(rem({ unit: 'once' }), 'Panda').recurrence).toBeNull();
  });

  it('baut eine Kalenderdatei', () => {
    const ics = buildIcs([{ reminder: rem({ unit: 'week', every: 2, note: 'a, b; c' }), dogName: 'Panda' }], new Date('2026-12-05T10:00:00Z'));
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261210\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20261211\r\n');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;INTERVAL=2\r\n');
    expect(ics).toContain('SUMMARY:Impfung (Panda)\r\n');
    expect(ics).toContain('DESCRIPTION:a\\, b\\; c\\nEingetragen von Felltagebuch\r\n');
    expect(ics).toContain('DTSTAMP:20261205T100000Z');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});

describe('Benachrichtigungen', () => {
  const now = atTime('2026-12-05', '08:00');
  const opts = { notifyDayOf: true, notifyBefore: true, notifyTime: '09:00' };

  it('plant am Tag und 3 Tage vorher zur gewählten Uhrzeit', () => {
    const plan = planNotifications([rem({ unit: 'once' })], dogs, opts, now, '2026-12-05');
    expect(plan.map((p) => [p.at.getDate(), p.at.getHours(), p.title, p.body])).toEqual([
      [7, 9, 'In 3 Tagen: Impfung', 'Panda · am 10.12.2026'],
      [10, 9, 'Heute fällig: Impfung', 'Panda'],
    ]);
  });

  it('beachtet die Schalter', () => {
    expect(planNotifications([rem({ unit: 'once' })], dogs, { ...opts, notifyBefore: false }, now, '2026-12-05')).toHaveLength(1);
    expect(planNotifications([rem({ unit: 'once' })], dogs, { ...opts, notifyDayOf: false, notifyBefore: false }, now, '2026-12-05')).toEqual([]);
  });

  it('überspringt Vergangenes, Erledigtes, Gelöschtes und fremde Hunde', () => {
    const today = rem({ unit: 'once', startDate: '2026-12-05' });
    expect(planNotifications([today], dogs, opts, atTime('2026-12-05', '10:00'), '2026-12-05')).toEqual([]);
    expect(planNotifications([rem({ unit: 'once', done: ['2026-12-10'] })], dogs, opts, now, '2026-12-05')).toEqual([]);
    expect(planNotifications([rem({ unit: 'once', deleted: true })], dogs, opts, now, '2026-12-05')).toEqual([]);
    expect(planNotifications([rem({ unit: 'once', dogId: 'fremd' })], dogs, opts, now, '2026-12-05')).toEqual([]);
  });

  it('begrenzt die Anzahl und sortiert nach Zeit', () => {
    const weekly = rem({ unit: 'week', every: 1, startDate: '2026-12-06' });
    const plan = planNotifications([weekly, rem({ id: 'r2', unit: 'week', startDate: '2026-12-07' })], dogs, opts, now, '2026-12-05');
    expect(plan).toHaveLength(MAX_NOTIFICATIONS);
    for (let i = 1; i < plan.length; i++) expect(plan[i].at.getTime()).toBeGreaterThanOrEqual(plan[i - 1].at.getTime());
  });
});

describe('Geräte-Einstellungen', () => {
  it('ergänzt Standardwerte und räumt auf', () => {
    expect(normalizeDeviceOptions(undefined)).toEqual(defaultDeviceOptions());
    const o = normalizeDeviceOptions({ notifyDayOf: true, notifyTime: '25:00', calendarLinks: { a: { eventId: 'e', calendarId: 'c' }, b: 'kaputt' } });
    expect(o.notifyDayOf).toBe(true);
    expect(o.notifyTime).toBe('09:00');
    expect(o.calendarLinks).toEqual({ a: { eventId: 'e', calendarId: 'c', hash: '' } });
  });
});
