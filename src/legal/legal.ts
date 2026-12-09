// Impressum, Datenschutzerklärung und "Konto löschen".
// Die Texte stehen in rechtliches.json, damit sie in der App und auf den Webseiten
// für die Stores (scripts/rechtliches-html.mjs) gleich sind.
import data from './rechtliches.json';

export type LegalPageId = 'impressum' | 'datenschutz' | 'konto-loeschen';

export type Provider = { name: string; zusatz: string; strasse: string; ort: string; email: string; telefon?: string };

export type LegalBlock = { kind: 'text'; text: string } | { kind: 'address'; lines: string[] };
export type LegalSection = { title: string; blocks: LegalBlock[] };
export type LegalPage = { title: string; sections: LegalSection[] };

type RawPage = { titel: string; abschnitte: { titel: string; absaetze: string[] }[] };
type RawData = { anbieter: Provider; stand: string; seiten: Record<LegalPageId, RawPage> };

export function addressLines(p: Provider): string[] {
  return [p.name, p.zusatz, p.strasse, p.ort].map((l) => l.trim()).filter(Boolean);
}

/** Setzt {email}, {stand} ein; ein Absatz "{anbieter}" wird zum Adressblock, "{telefon}" zur Telefonzeile (entfällt, wenn leer). */
export function buildPage(raw: RawData, id: LegalPageId): LegalPage {
  const page = raw.seiten[id];
  const fill = (t: string) => t.replace(/\{email\}/g, raw.anbieter.email.trim()).replace(/\{stand\}/g, raw.stand);
  return {
    title: page.titel,
    sections: page.abschnitte.map((s) => ({
      title: s.titel,
      blocks: s.absaetze
        .filter((a) => a.trim() !== '{telefon}' || !!raw.anbieter.telefon?.trim())
        .map((a): LegalBlock => {
          if (a.trim() === '{anbieter}') return { kind: 'address', lines: addressLines(raw.anbieter) };
          if (a.trim() === '{telefon}') return { kind: 'text', text: `Telefon: ${raw.anbieter.telefon?.trim()}` };
          return { kind: 'text', text: fill(a) };
        }),
    })),
  };
}

export const legalData = data as RawData;

export function legalPage(id: LegalPageId): LegalPage {
  return buildPage(legalData, id);
}
