import { describe, expect, it } from '@jest/globals';

import {
  addMonthsClamped,
  doneEntryChange,
  dueReminders,
  lastOnOrBefore,
  nextOnOrAfter,
  normalizeReminder,
  occurrencesBetween,
  parseDate,
  reminderDays,
  remindersOn,
  repeatLabel,
  withDone,
  type Reminder,
} from '../reminders';

const base = (over: Partial<Reminder>): Reminder =>
  normalizeReminder({ id: 'r', dogId: 'd', kind: 'vaccination', unit: 'once', every: 1, startDate: '2026-12-10', ...over });

describe('Wiederholungen', () => {
  it('wöchentlich und alle x Wochen', () => {
    const r = base({ unit: 'week', every: 2, startDate: '2026-12-01' });
    expect(occurrencesBetween(r, '2026-12-01', '2027-01-15')).toEqual(['2026-12-01', '2026-12-15', '2026-12-29', '2027-01-12']);
    expect(lastOnOrBefore(r, '2026-12-20')).toBe('2026-12-15');
    expect(nextOnOrAfter(r, '2026-12-20')).toBe('2026-12-29');
    expect(nextOnOrAfter(r, '2026-12-15')).toBe('2026-12-15');
  });

  it('monatlich bleibt beim Tag und nimmt bei kurzen Monaten den letzten Tag', () => {
    expect(addMonthsClamped('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonthsClamped('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonthsClamped('2027-11-15', 3)).toBe('2028-02-15');
    const r = base({ unit: 'month', every: 1, startDate: '2027-01-31' });
    expect(occurrencesBetween(r, '2027-01-01', '2027-04-30')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
    expect(lastOnOrBefore(r, '2027-03-30')).toBe('2027-02-28');
    const three = base({ unit: 'month', every: 3, startDate: '2026-12-05' });
    expect(occurrencesBetween(three, '2026-12-01', '2027-12-31')).toEqual(['2026-12-05', '2027-03-05', '2027-06-05', '2027-09-05', '2027-12-05']);
  });

  it('jährlich, auch am 29. Februar', () => {
    const r = base({ unit: 'year', every: 1, startDate: '2028-02-29' });
    expect(occurrencesBetween(r, '2028-01-01', '2030-12-31')).toEqual(['2028-02-29', '2029-02-28', '2030-02-28']);
  });

  it('einmalig', () => {
    const r = base({ unit: 'once', startDate: '2026-12-10' });
    expect(occurrencesBetween(r, '2026-01-01', '2030-01-01')).toEqual(['2026-12-10']);
    expect(nextOnOrAfter(r, '2026-12-11')).toBeNull();
    expect(lastOnOrBefore(r, '2026-12-09')).toBeNull();
  });

  it('Beschriftungen', () => {
    expect(repeatLabel('week', 1)).toBe('Jede Woche');
    expect(repeatLabel('week', 3)).toBe('Alle 3 Wochen');
    expect(repeatLabel('month', 6)).toBe('Alle 6 Monate');
    expect(repeatLabel('year', 1)).toBe('Einmal im Jahr');
    expect(repeatLabel('once', 1)).toBe('Einmalig');
  });
});

describe('Fällige Erinnerungen', () => {
  const vacc = base({ id: 'a', kind: 'vaccination', unit: 'year', startDate: '2026-12-04' });
  const worm = base({ id: 'b', kind: 'deworming', unit: 'month', every: 3, startDate: '2026-09-01' });
  const later = base({ id: 'c', kind: 'vet', unit: 'once', startDate: '2026-12-24' });

  it('zeigt heute fällige und überfällige, nicht künftige', () => {
    const due = dueReminders([vacc, worm, later], '2026-12-04');
    expect(due.map((d) => [d.reminder.id, d.date, d.overdue])).toEqual([
      ['b', '2026-12-01', true],
      ['a', '2026-12-04', false],
    ]);
  });

  it('erledigte und gelöschte verschwinden', () => {
    const done = { ...worm, done: withDone(worm, '2026-12-01') };
    const gone = { ...vacc, deleted: true };
    expect(dueReminders([done, gone], '2026-12-04')).toEqual([]);
  });

  it('nur der letzte verpasste Termin zählt', () => {
    const weekly = base({ id: 'w', unit: 'week', startDate: '2026-11-01' });
    expect(dueReminders([weekly], '2026-12-04').map((d) => d.date)).toEqual(['2026-11-29']);
  });

  it('Tage und Tagesansicht', () => {
    expect([...reminderDays([vacc, worm, later], '2026-12-01', '2026-12-31')].sort()).toEqual(['2026-12-01', '2026-12-04', '2026-12-24']);
    expect(remindersOn([vacc, worm], '2026-12-04').map((x) => x.reminder.id)).toEqual(['a']);
  });
});

describe('Erledigen und Eingaben', () => {
  it('trägt ein Ereignis oder eine Notiz ein', () => {
    expect(doneEntryChange(base({ kind: 'deworming' }))).toEqual({ item: { category: 'events', label: 'Wurmkur' } });
    expect(doneEntryChange(base({ kind: 'medication', note: 'Apoquel' }))).toEqual({ noteLine: 'Erledigt: Medikament (Apoquel)' });
    expect(doneEntryChange(base({ kind: 'custom', customLabel: 'Krallen schneiden' }))).toEqual({ noteLine: 'Erledigt: Krallen schneiden' });
  });

  it('behält höchstens 30 erledigte Termine', () => {
    let r = base({ unit: 'week', startDate: '2026-01-01' });
    for (const d of occurrencesBetween(r, '2026-01-01', '2026-12-31')) r = { ...r, done: withDone(r, d) };
    expect(r.done).toHaveLength(30);
    expect(r.done[29]).toBe('2026-12-31');
  });

  it('liest Datumsangaben', () => {
    expect(parseDate('1.2.2027')).toEqual({ ok: true, value: '2027-02-01' });
    expect(parseDate('31.02.2027').ok).toBe(false);
    expect(parseDate('morgen').ok).toBe(false);
  });

  it('räumt ungültige Werte auf', () => {
    const r = normalizeReminder({ id: 'x', dogId: 'd', kind: 'quatsch' as never, unit: 'week', every: 500, done: ['2026-01-01', 'kaputt'] as never });
    expect(r.kind).toBe('custom');
    expect(r.every).toBe(52);
    expect(r.done).toEqual(['2026-01-01']);
    expect(normalizeReminder({ id: 'y', dogId: 'd', unit: 'once', every: 4 }).every).toBe(1);
  });
});
