// Weitere Angaben im Hundeprofil (Fütterung, Medikamente, Krankheiten, Chip, Halter*innen).
// Sie werden als ein Paket gespeichert (lokal im Hund, auf dem Server in der Spalte "details"),
// damit später leicht weitere Felder dazukommen können.

import type { DateKey } from './types';

/** '' = nichts gewählt, 'none' = keine, 'unknown' = nicht bekannt */
export type KnownStatus = '' | 'none' | 'unknown';

export type Keeper = {
  name: string;
  /** Geburtsdatum als DateKey oder leer */
  birthday: DateKey | '';
  /** "Wohnhaft in" */
  residence: string;
  phone: string;
};

export type DogDetails = {
  /** Anzahl Portionen pro Tag, null = nicht angegeben */
  feedingPortions: number | null;
  /** Uhrzeiten "HH:MM", eine je Portion (leere Einträge erlaubt) */
  feedingTimes: string[];
  /** true = Uhrzeit egal */
  feedingAnyTime: boolean;
  medicationStatus: KnownStatus;
  medicationDose: string;
  medicationFrequency: string;
  conditions: string;
  conditionsStatus: KnownStatus;
  chipNumber: string;
  /** höchstens zwei */
  keepers: Keeper[];
};

export const MAX_PORTIONS = 6;
export const MAX_KEEPERS = 2;

export const emptyKeeper = (): Keeper => ({ name: '', birthday: '', residence: '', phone: '' });

export const emptyDetails = (): DogDetails => ({
  feedingPortions: null,
  feedingTimes: [],
  feedingAnyTime: false,
  medicationStatus: '',
  medicationDose: '',
  medicationFrequency: '',
  conditions: '',
  conditionsStatus: '',
  chipNumber: '',
  keepers: [],
});

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const status = (v: unknown): KnownStatus => (v === 'none' || v === 'unknown' ? v : '');
const isDateKey = (v: unknown): v is DateKey => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Macht aus gespeicherten oder vom Server geladenen Daten sicher ein vollständiges Paket. */
export function normalizeDetails(raw: unknown): DogDetails {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const portions =
    typeof r.feedingPortions === 'number' && Number.isInteger(r.feedingPortions) && r.feedingPortions >= 1
      ? Math.min(r.feedingPortions, MAX_PORTIONS)
      : null;
  const times = Array.isArray(r.feedingTimes) ? r.feedingTimes.map((t) => (typeof t === 'string' && parseTime(t) === t ? t : '')) : [];
  const keepers = Array.isArray(r.keepers)
    ? r.keepers.slice(0, MAX_KEEPERS).map((k): Keeper => {
        const o = k && typeof k === 'object' ? (k as Record<string, unknown>) : {};
        return {
          name: str(o.name, 80),
          birthday: isDateKey(o.birthday) ? o.birthday : '',
          residence: str(o.residence, 200),
          phone: str(o.phone, 40),
        };
      })
    : [];
  return {
    feedingPortions: portions,
    feedingTimes: portions ? times.slice(0, portions) : [],
    feedingAnyTime: r.feedingAnyTime === true,
    medicationStatus: status(r.medicationStatus),
    medicationDose: str(r.medicationDose, 200),
    medicationFrequency: str(r.medicationFrequency, 200),
    conditions: str(r.conditions, 1000),
    conditionsStatus: status(r.conditionsStatus),
    chipNumber: str(r.chipNumber, 40),
    keepers,
  };
}

/**
 * Liest eine Uhrzeit wie "7", "7:30", "07.30" oder "1830" und gibt "HH:MM" zurück.
 * Leer bleibt leer; Ungültiges ergibt null.
 */
export function parseTime(input: string): string | '' | null {
  const s = input.trim().replace(/\s*uhr$/i, '');
  if (!s) return '';
  let h: number;
  let m: number;
  const sep = s.match(/^(\d{1,2})[:.](\d{2})$/);
  if (sep) {
    h = Number(sep[1]);
    m = Number(sep[2]);
  } else if (/^\d{1,2}$/.test(s)) {
    h = Number(s);
    m = 0;
  } else if (/^\d{3,4}$/.test(s)) {
    h = Number(s.slice(0, -2));
    m = Number(s.slice(-2));
  } else {
    return null;
  }
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Kurztext zur Fütterung, z. B. "2 Portionen: 07:00 und 18:00 Uhr" oder "3 Portionen, Uhrzeit egal". */
export function feedingSummary(d: DogDetails): string {
  if (!d.feedingPortions) return d.feedingAnyTime ? 'Uhrzeit egal' : '';
  const count = `${d.feedingPortions} ${d.feedingPortions === 1 ? 'Portion' : 'Portionen'}`;
  if (d.feedingAnyTime) return `${count}, Uhrzeit egal`;
  const times = d.feedingTimes.filter(Boolean);
  if (!times.length) return count;
  const list = times.length === 1 ? times[0] : `${times.slice(0, -1).join(', ')} und ${times[times.length - 1]}`;
  return `${count}: ${list} Uhr`;
}

export const STATUS_LABELS = {
  medication: { none: 'Nimmt keine Medikamente', unknown: 'Nicht bekannt' },
  conditions: { none: 'Keine Krankheiten', unknown: 'Nicht bekannt' },
} as const;
