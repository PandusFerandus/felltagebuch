import type { CategoryId } from '../types';

export type Category = {
  id: CategoryId;
  /** Überschrift beim Eintragen */
  name: string;
  /** Kurzname für Legende und Startseite */
  short: string;
  color: string;
  items: string[];
};

/**
 * Umbenannte Punkte: alter Name → neuer Name, je Kategorie.
 * Gespeicherte Einträge mit dem alten Namen werden beim Lesen auf den neuen umgestellt.
 */
export const dogRenamedItems: Partial<Record<CategoryId, Record<string, string>>> = {
  digestion: { 'Kein Haufen': 'Kein Kotabsatz' },
};

/** Fester Punktekatalog für Hunde. */
export const dogCatalog: Category[] = [
  {
    id: 'events',
    name: 'Ereignisse',
    short: 'Ereignisse',
    color: '#1F5C99',
    items: [
      'Urlaub', 'Unfall', 'Deckakt', 'Läufigkeit', 'Impfung', 'Tierarztbesuch', 'Wurmkur',
      'Floh-/Zeckenschutz', 'Hundefriseur', 'Gebadet', 'Hundesport', 'Physiotherapie', 'Futterwechsel',
    ],
  },
  {
    id: 'skin',
    name: 'Haut, Haar & Ohren',
    short: 'Haut & Ohren',
    color: '#B26B00',
    items: [
      'Pfoten lecken', 'Schütteln', 'Ohren kratzen', 'Haarausfall', 'Juckreiz', 'Rötung', 'Schuppen',
      'Hotspot', 'Ohrgeruch', 'Fellgeruch',
    ],
  },
  {
    id: 'digestion',
    name: 'Verdauung',
    short: 'Verdauung',
    color: '#6A4590',
    items: [
      'Durchfall', 'Weicher Kot', 'Kein Kotabsatz', 'Ungewöhnliche Farbe', 'Blut im Kot', 'Erbrechen',
      'Blähungen', 'Appetitlos', 'Gras fressen',
    ],
  },
  {
    id: 'joints',
    name: 'Gelenke & Muskeln',
    short: 'Gelenke & Muskeln',
    color: '#B03A7A',
    items: [
      'Muskelzittern', 'Humpeln', 'Steifheit', 'Mühe beim Aufstehen', 'Meidet Treppen', 'Springt nicht',
      'Schonhaltung', 'Schmerzlaute', 'Bewegungsunlust',
    ],
  },
];
