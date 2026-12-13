import { catalogFor } from './catalog';
import { addDays, daysBetween, endOfMonth, MONTH_NAMES, startOfMonth, stripRange, fromDateKey, toDateKey } from './dates';
import type { CategoryId, DateKey, DayEntry, Species } from './types';

/** Monat als JJJJ-MM */
export type MonthKey = string;

export const monthOf = (day: DateKey): MonthKey => day.slice(0, 7);

export function monthName(month: MonthKey): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function shortMonthName(month: MonthKey): string {
  return MONTH_NAMES[Number(month.slice(5, 7)) - 1].slice(0, 3);
}

export function shiftMonth(month: MonthKey, by: number): MonthKey {
  return monthOf(startOfMonth(`${month}-01`, by));
}

/** Alle wählbaren Monate: wie die Kalenderleiste, optional nur bis zum aktuellen Monat. */
export function availableMonths(today: DateKey, entryDates: DateKey[], opts: { untilToday?: boolean } = {}): MonthKey[] {
  const { from, to } = stripRange(today, entryDates);
  const last = opts.untilToday ? monthOf(today) : monthOf(to);
  const out: MonthKey[] = [];
  for (let m = monthOf(from); m <= last; m = shiftMonth(m, 1)) out.push(m);
  return out;
}

/** Tage eines Monats und Anzahl leerer Felder davor (Woche beginnt am Montag). */
export function monthGrid(month: MonthKey): { blanks: number; days: DateKey[] } {
  const first = `${month}-01`;
  const blanks = (fromDateKey(first).getDay() + 6) % 7;
  return { blanks, days: daysBetween(first, endOfMonth(first)) };
}

/** Welcher Tag wird beim Monatswechsel gewählt: heute, sonst letzter (Vergangenheit) bzw. erster Tag (Zukunft). */
export function defaultDayForMonth(month: MonthKey, today: DateKey): DateKey {
  if (month === monthOf(today)) return today;
  return month < monthOf(today) ? endOfMonth(`${month}-01`) : `${month}-01`;
}

/** Einträge eines Monats bis einschließlich heute, nach Datum sortiert. */
export function entriesInMonth(entries: Record<DateKey, DayEntry>, month: MonthKey, today: DateKey): DayEntry[] {
  return Object.values(entries)
    .filter((e) => monthOf(e.date) === month && e.date <= today)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

export type ItemStat = { category: CategoryId; label: string; days: number; color: string };

/** "An wie vielen Tagen?": je Punkt die Anzahl Tage, häufigstes zuerst (bei Gleichstand Katalog-Reihenfolge). */
export function itemStats(species: Species, monthEntries: DayEntry[]): ItemStat[] {
  const catalog = catalogFor(species);
  const order = new Map(catalog.map((c, i) => [c.id, i]));
  const counts = new Map<string, ItemStat & { first: number }>();
  let seen = 0;
  for (const e of monthEntries) {
    const unique = new Map(e.items.map((i) => [`${i.category}\u0000${i.label}`, i]));
    for (const [key, i] of unique) {
      const s = counts.get(key);
      if (s) s.days += 1;
      else {
        const color = catalog.find((c) => c.id === i.category)?.color ?? '#4F6356';
        const base = catalog.find((c) => c.id === i.category)?.items.indexOf(i.label) ?? -1;
        counts.set(key, { ...i, days: 1, color, first: (order.get(i.category) ?? 9) * 10000 + (base < 0 ? 5000 + seen++ : base) });
      }
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.days - a.days || a.first - b.first)
    .map(({ first: _first, ...rest }) => rest);
}

export type WeightPoint = { date: DateKey; kg: number };

export function weightPoints(monthEntries: DayEntry[]): WeightPoint[] {
  return monthEntries.filter((e) => e.weightKg != null).map((e) => ({ date: e.date, kg: e.weightKg as number }));
}

/** Wählbare Zeiträume für Verlauf und Export (in Monaten, jeweils bis heute). */
export const RANGE_MONTHS = [1, 3, 6, 12] as const;
export type RangeMonths = (typeof RANGE_MONTHS)[number];

export const RANGE_LABELS: Record<RangeMonths, string> = {
  1: 'Letzter Monat',
  3: 'Letzte 3 Monate',
  6: 'Letzte 6 Monate',
  12: 'Letzte 12 Monate',
};

export type DateRange = { from: DateKey; to: DateKey };

/** Liest einen Zeitraum aus einem Link-Parameter; unbekannte Werte ergeben "Letzter Monat". */
export function parseRangeMonths(value: unknown): RangeMonths {
  const n = Number(value);
  return (RANGE_MONTHS as readonly number[]).includes(n) ? (n as RangeMonths) : 1;
}

/**
 * Die letzten `months` Monate bis einschließlich heute.
 * Beispiel: heute 13.12.2026, 1 Monat → 14.11.2026–13.12.2026.
 * Gibt es den Tag im Startmonat nicht (z. B. 31.), zählt der letzte Tag dieses Monats.
 */
export function lastMonthsRange(today: DateKey, months: number): DateRange {
  const [y, m, d] = today.split('-').map(Number);
  const lastDay = new Date(y, m - 1 - months + 1, 0, 12).getDate();
  const start = toDateKey(new Date(y, m - 1 - months, Math.min(d, lastDay), 12));
  return { from: addDays(start, 1), to: today };
}

/** Einträge im Zeitraum (nie nach heute), nach Datum sortiert. */
export function entriesInRange(entries: Record<DateKey, DayEntry>, range: DateRange, today: DateKey): DayEntry[] {
  const to = range.to < today ? range.to : today;
  return Object.values(entries)
    .filter((e) => e.date >= range.from && e.date <= to)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Anzahl Tage im Zeitraum (einschließlich Anfang und Ende). */
export function rangeDayCount(range: DateRange): number {
  return Math.round((fromDateKey(range.to).getTime() - fromDateKey(range.from).getTime()) / 86400000) + 1;
}

/** Position eines Tages im Zeitraum, 0 = erster Tag. */
export function dayIndexInRange(range: DateRange, day: DateKey): number {
  return Math.round((fromDateKey(day).getTime() - fromDateKey(range.from).getTime()) / 86400000);
}
