// Weitere Angaben im Hundeprofil (Geschlecht, Fütterung, Medikamente, Krankheiten, Chip, Halter*innen, Notfallkontakt).
// Sie werden als ein Paket gespeichert (lokal im Hund, auf dem Server in der Spalte "details"),
// damit später leicht weitere Felder dazukommen können.

import type { DateKey } from './types';

/** '' = nichts gewählt, 'yes' = ja (Angaben folgen), 'none' = nein/keine, 'unknown' = nicht bekannt */
export type KnownStatus = '' | 'yes' | 'none' | 'unknown';

/** '' = nicht angegeben */
export type DogSex = '' | 'male' | 'female';

export type EmergencyContact = {
  name: string;
  address: string;
  phone: string;
};

export type Keeper = {
  name: string;
  /** Geburtsdatum als DateKey oder leer */
  birthday: DateKey | '';
  /** "Wohnhaft in" */
  residence: string;
  phone: string;
};

export type DogDetails = {
  sex: DogSex;
  neutered: boolean;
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
  emergencyContact: EmergencyContact;
};

export const MAX_PORTIONS = 6;
export const MAX_KEEPERS = 2;

export const emptyKeeper = (): Keeper => ({ name: '', birthday: '', residence: '', phone: '' });
export const emptyEmergencyContact = (): EmergencyContact => ({ name: '', address: '', phone: '' });

export const emptyDetails = (): DogDetails => ({
  sex: '',
  neutered: false,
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
  emergencyContact: emptyEmergencyContact(),
});

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const status = (v: unknown): KnownStatus => (v === 'yes' || v === 'none' || v === 'unknown' ? v : '');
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
  const ec = r.emergencyContact && typeof r.emergencyContact === 'object' ? (r.emergencyContact as Record<string, unknown>) : {};
  return {
    sex: r.sex === 'male' || r.sex === 'female' ? r.sex : '',
    neutered: r.neutered === true,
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
    emergencyContact: { name: str(ec.name, 80), address: str(ec.address, 200), phone: str(ec.phone, 40) },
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

/** Texte im PDF, wenn "Nein" oder "Nicht bekannt" gewählt ist */
export const STATUS_LABELS = {
  medication: { none: 'Nimmt keine Medikamente', unknown: 'Nicht bekannt' },
  conditions: { none: 'Keine Krankheiten oder Allergien', unknown: 'Nicht bekannt' },
} as const;

/** Auswahl im Hundeprofil */
export const CHOICE_LABELS = { yes: 'Ja', none: 'Nein', unknown: 'Nicht bekannt' } as const;

export const SEX_LABELS = { male: 'Rüde', female: 'Hündin' } as const;

/** z. B. "Hündin, kastriert"; leer, wenn nichts angegeben ist */
export function sexSummary(d: Pick<DogDetails, 'sex' | 'neutered'>): string {
  return [d.sex ? SEX_LABELS[d.sex] : '', d.neutered ? 'kastriert' : ''].filter(Boolean).join(', ');
}
