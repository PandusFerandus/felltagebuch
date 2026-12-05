import { describe, expect, it } from '@jest/globals';

import { addressLines, buildPage, legalData, legalPage } from '../legal';

const raw = {
  anbieter: { name: 'Anna Beispiel', zusatz: '', strasse: 'Weg 1', ort: '12345 Ort', email: 'test@example.org' },
  stand: 'November 2026',
  seiten: {
    impressum: { titel: 'Impressum', abschnitte: [{ titel: 'Angaben', absaetze: ['{anbieter}', 'E-Mail: {email}'] }] },
    datenschutz: { titel: 'Datenschutz', abschnitte: [{ titel: 'Stand', absaetze: ['{stand}'] }] },
    'konto-loeschen': { titel: 'Konto löschen', abschnitte: [] },
  },
};

describe('Rechtliche Seiten', () => {
  it('setzt Adresse, E-Mail und Stand ein', () => {
    const page = buildPage(raw, 'impressum');
    expect(page.sections[0].blocks).toEqual([
      { kind: 'address', lines: ['Anna Beispiel', 'Weg 1', '12345 Ort'] },
      { kind: 'text', text: 'E-Mail: test@example.org' },
    ]);
    expect(buildPage(raw, 'datenschutz').sections[0].blocks).toEqual([{ kind: 'text', text: 'November 2026' }]);
  });

  it('nimmt einen c/o-Zusatz in die Adresse auf', () => {
    expect(addressLines({ ...raw.anbieter, zusatz: 'c/o Service' })).toEqual(['Anna Beispiel', 'c/o Service', 'Weg 1', '12345 Ort']);
  });

  it('alle drei Seiten sind vollständig und ohne übrige Platzhalter in geschweiften Klammern', () => {
    for (const id of ['impressum', 'datenschutz', 'konto-loeschen'] as const) {
      const page = legalPage(id);
      expect(page.sections.length).toBeGreaterThan(0);
      expect(JSON.stringify(page)).not.toMatch(/\{(email|stand|anbieter)\}/);
    }
    expect(legalData.anbieter.email).toContain('@');
  });

  it('zeigt die Telefonnummer nur, wenn eine eingetragen ist', () => {
    const page = { titel: 'Impressum', abschnitte: [{ titel: 'Kontakt', absaetze: ['E-Mail: {email}', '{telefon}'] }] };
    const withPage = (telefon?: string) =>
      buildPage({ ...raw, anbieter: { ...raw.anbieter, telefon }, seiten: { ...raw.seiten, impressum: page } }, 'impressum').sections[0].blocks;
    expect(withPage(undefined)).toEqual([{ kind: 'text', text: 'E-Mail: test@example.org' }]);
    expect(withPage('  ')).toHaveLength(1);
    expect(withPage('0221 123')[1]).toEqual({ kind: 'text', text: 'Telefon: 0221 123' });
  });

  it('das echte Impressum enthält keine Platzhalter mehr', () => {
    const texts = legalPage('impressum').sections.flatMap((sec) => sec.blocks.flatMap((b) => (b.kind === 'address' ? b.lines : [b.text])));
    expect(texts.join('\n')).not.toMatch(/\[|\]/);
  });
});
