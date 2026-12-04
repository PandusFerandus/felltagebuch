// Erinnerungen (Impfung, Wurmkur, Tierarzt …) mit Wiederholung.
// Sie werden nur in der App angezeigt (keine Benachrichtigungen aufs Handy).

import { isDateKey } from './dates';
import type { DateKey, SelectedItem } from './types';

export type ReminderKind = 'vaccination' | 'deworming' | 'parasites' | 'vet' | 'medication' | 'groomer' | 'physio' | 'custom';
export type RepeatUnit = 'once' | 'week' | 'month' | 'year';

export type Reminder = {
  id: string;
  dogId: string;
  kind: ReminderKind;
  /** Bei "Eigene Erinnerung" der selbst geschriebene Text, sonst leer */
  customLabel: string;
  /** z. B. Name des Medikaments oder Impfstoffs */
  note: string;
  unit: RepeatUnit;
  /** alle `every` Wochen/Monate/Jahre */
  every: number;
  /** erster Termin */
  startDate: DateKey;
  /** erledigte Termine (Datum des Termins, nicht des Erledigens) */
  done: DateKey[];
  /** gelöscht (bleibt als Vermerk, damit das Löschen auf andere Geräte übertragen wird) */
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
};

/** Auswahlliste "Woran erinnern?" – Reihenfolge wie im Menü */
export const REMINDER_KINDS: { kind: ReminderKind; label: string; event: string | null }[] = [
  { kind: 'vaccination', label: 'Impfung', event: 'Impfung' },
  { kind: 'deworming', label: 'Wurmkur', event: 'Wurmkur' },
  { kind: 'parasites', label: 'Floh-/Zeckenschutz', event: 'Floh-/Zeckenschutz' },
  { kind: 'vet', label: 'Tierarztbesuch', event: 'Tierarztbesuch' },
  { kind: 'medication', label: 'Medikament', event: null },
  { kind: 'groomer', label: 'Hundefriseur', event: 'Hundefriseur' },
  { kind: 'physio', label: 'Physiotherapie', event: 'Physiotherapie' },
  { kind: 'custom', label: 'Eigene Erinnerung', event: null },
];

export const REPEAT_UNITS: { unit: RepeatUnit; label: string; max: number }[] = [
  { unit: 'once', label: 'Einmalig', max: 1 },
  { unit: 'week', label: 'Wöchentlich', max: 52 },
  { unit: 'month', label: 'Monatlich', max: 24 },
  { unit: 'year', label: 'Jährlich', max: 5 },
];

export const MAX_DONE = 30;

/** Anzeigename, z. B. "Impfung" oder der eigene Text */
export function reminderTitle(r: Pick<Reminder, 'kind' | 'customLabel'>): string {
  if (r.kind === 'custom') return r.customLabel.trim() || 'Erinnerung';
  return REMINDER_KINDS.find((k) => k.kind === r.kind)?.label ?? 'Erinnerung';
}

/** z. B. "Jede Woche", "Alle 3 Monate", "Einmal im Jahr" */
export function repeatLabel(unit: RepeatUnit, every: number): string {
  const n = Math.max(1, Math.floor(every));
  switch (unit) {
    case 'once':
      return 'Einmalig';
    case 'week':
      return n === 1 ? 'Jede Woche' : `Alle ${n} Wochen`;
    case 'month':
      return n === 1 ? 'Jeden Monat' : `Alle ${n} Monate`;
    case 'year':
      return n === 1 ? 'Einmal im Jahr' : `Alle ${n} Jahre`;
  }
}

// --- Datumsrechnung ohne Zeitzonen (alles als JJJJ-MM-TT) -------------------

const parts = (k: DateKey) => k.split('-').map(Number) as [number, number, number];
const key = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const dayNumber = (k: DateKey) => {
  const [y, m, d] = parts(k);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};
const fromDayNumber = (n: number) => {
  const d = new Date(n * 86_400_000);
  return key(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
};
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Verschiebt um Monate; gibt es den Tag im Zielmonat nicht (z. B. 31.), wird der letzte Tag genommen. */
export function addMonthsClamped(start: DateKey, months: number): DateKey {
  const [y, m, d] = parts(start);
  const total = y * 12 + (m - 1) + months;
  const ty = Math.floor(total / 12);
  const tm = (total % 12) + 1;
  return key(ty, tm, Math.min(d, daysInMonth(ty, tm)));
}

const step = (r: Pick<Reminder, 'unit' | 'every'>) => Math.max(1, Math.floor(r.every) || 1);

/** Der k-te Termin (k = 0 ist der erste) */
export function occurrence(r: Pick<Reminder, 'unit' | 'every' | 'startDate'>, k: number): DateKey {
  const s = step(r);
  switch (r.unit) {
    case 'once':
      return r.startDate;
    case 'week':
      return fromDayNumber(dayNumber(r.startDate) + 7 * s * k);
    case 'month':
      return addMonthsClamped(r.startDate, s * k);
    case 'year':
      return addMonthsClamped(r.startDate, 12 * s * k);
  }
}

/** Nummer des letzten Termins am oder vor `date`, oder -1 */
function indexOnOrBefore(r: Pick<Reminder, 'unit' | 'every' | 'startDate'>, date: DateKey): number {
  if (date < r.startDate) return -1;
  if (r.unit === 'once') return 0;
  const s = step(r);
  let k: number;
  if (r.unit === 'week') {
    k = Math.floor((dayNumber(date) - dayNumber(r.startDate)) / (7 * s));
  } else {
    const [y1, m1] = parts(r.startDate);
    const [y2, m2] = parts(date);
    const months = (y2 - y1) * 12 + (m2 - m1);
    k = Math.floor(months / (r.unit === 'year' ? 12 * s : s));
  }
  while (k > 0 && occurrence(r, k) > date) k--;
  return k;
}

/** Letzter Termin am oder vor `date` */
export function lastOnOrBefore(r: Pick<Reminder, 'unit' | 'every' | 'startDate'>, date: DateKey): DateKey | null {
  const k = indexOnOrBefore(r, date);
  return k < 0 ? null : occurrence(r, k);
}

/** Nächster Termin am oder nach `date` */
export function nextOnOrAfter(r: Pick<Reminder, 'unit' | 'every' | 'startDate'>, date: DateKey): DateKey | null {
  const k = indexOnOrBefore(r, date);
  if (k < 0) return r.startDate;
  const at = occurrence(r, k);
  if (at === date) return at;
  return r.unit === 'once' ? null : occurrence(r, k + 1);
}

/** Alle Termine zwischen `from` und `to` (einschließlich) */
export function occurrencesBetween(r: Pick<Reminder, 'unit' | 'every' | 'startDate'>, from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = [];
  if (to < r.startDate) return out;
  let k = Math.max(0, indexOnOrBefore(r, from));
  for (let guard = 0; guard < 1000; guard++, k++) {
    const at = occurrence(r, k);
    if (at > to) break;
    if (at >= from) out.push(at);
    if (r.unit === 'once') break;
  }
  return out;
}

export type DueReminder = { reminder: Reminder; date: DateKey; overdue: boolean };

/**
 * Was heute ansteht: je Erinnerung der letzte Termin bis heute, wenn er noch nicht erledigt ist.
 * Ältere, verpasste Termine zählen nicht mehr extra. Überfällige zuerst.
 */
export function dueReminders(reminders: Reminder[], today: DateKey): DueReminder[] {
  const out: DueReminder[] = [];
  for (const r of reminders) {
    if (r.deleted) continue;
    const last = lastOnOrBefore(r, today);
    if (last && !r.done.includes(last)) out.push({ reminder: r, date: last, overdue: last < today });
  }
  return out.sort((a, b) => (a.date === b.date ? reminderTitle(a.reminder).localeCompare(reminderTitle(b.reminder), 'de') : a.date < b.date ? -1 : 1));
}

/** Erinnerungen an einem Tag (für Kalender und Tagesansicht) */
export function remindersOn(reminders: Reminder[], date: DateKey): { reminder: Reminder; done: boolean }[] {
  return reminders
    .filter((r) => !r.deleted && occurrencesBetween(r, date, date).length > 0)
    .map((r) => ({ reminder: r, done: r.done.includes(date) }));
}

/** Alle Tage mit Erinnerungen in einem Zeitraum (für die Glocken im Kalender) */
export function reminderDays(reminders: Reminder[], from: DateKey, to: DateKey): Set<DateKey> {
  const days = new Set<DateKey>();
  for (const r of reminders) {
    if (r.deleted) continue;
    for (const d of occurrencesBetween(r, from, to)) days.add(d);
  }
  return days;
}

/** Termin als erledigt vermerken (die letzten 30 werden behalten) */
export function withDone(r: Reminder, date: DateKey): DateKey[] {
  return [...r.done.filter((d) => d !== date), date].sort().slice(-MAX_DONE);
}

/**
 * Was beim Tippen auf "Erledigt" in den heutigen Tag eingetragen wird:
 * ein Ereignis (z. B. Impfung) oder – bei Medikament und eigenen Erinnerungen – eine Zeile in den Notizen.
 */
export function doneEntryChange(r: Reminder): { item: SelectedItem } | { noteLine: string } {
  const event = REMINDER_KINDS.find((k) => k.kind === r.kind)?.event;
  if (event) return { item: { category: 'events', label: event } };
  const detail = r.note.trim() ? ` (${r.note.trim()})` : '';
  return { noteLine: `Erledigt: ${reminderTitle(r)}${detail}` };
}

/** Liest ein Datum TT.MM.JJJJ (auch 1.2.2027). Ergebnis: Datum oder Fehlermeldung. */
export function parseDate(text: string): { ok: true; value: DateKey } | { ok: false; message: string } {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text.trim());
  if (!m) return { ok: false, message: 'Bitte gib das Datum so ein: TT.MM.JJJJ, z. B. 15.03.2027.' };
  const k = key(Number(m[3]), Number(m[2]), Number(m[1]));
  if (!isDateKey(k)) return { ok: false, message: 'Diesen Tag gibt es nicht. Bitte prüfe das Datum.' };
  if (k < '2000-01-01' || k > '2100-12-31') return { ok: false, message: 'Bitte prüfe das Jahr.' };
  return { ok: true, value: k };
}

/** Macht aus gespeicherten oder vom Server geladenen Daten sicher eine gültige Erinnerung. */
export function normalizeReminder(raw: Partial<Reminder> & Pick<Reminder, 'id' | 'dogId'>): Reminder {
  const kind = REMINDER_KINDS.some((k) => k.kind === raw.kind) ? (raw.kind as ReminderKind) : 'custom';
  const unitInfo = REPEAT_UNITS.find((u) => u.unit === raw.unit) ?? REPEAT_UNITS[0];
  const every = Math.min(Math.max(1, Math.floor(Number(raw.every) || 1)), unitInfo.max);
  return {
    id: raw.id,
    dogId: raw.dogId,
    kind,
    customLabel: typeof raw.customLabel === 'string' ? raw.customLabel.slice(0, 60) : '',
    note: typeof raw.note === 'string' ? raw.note.slice(0, 200) : '',
    unit: unitInfo.unit,
    every: unitInfo.unit === 'once' ? 1 : every,
    startDate: raw.startDate && isDateKey(raw.startDate) ? raw.startDate : '2000-01-01',
    done: Array.isArray(raw.done) ? raw.done.filter((d): d is DateKey => typeof d === 'string' && isDateKey(d)).sort().slice(-MAX_DONE) : [],
    deleted: raw.deleted === true,
    createdAt: raw.createdAt ?? '',
    updatedAt: raw.updatedAt ?? '',
  };
}
