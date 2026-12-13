import { describe, expect, it } from '@jest/globals';

import { emptyDetails } from '../dog-details';
import { escapeHtml, monthReportHtml, periodLabel, profileFacts, profileHtml, rangeLabel, rangeReportHtml } from '../pdf-html';
import type { DayEntry, Dog } from '../types';

const today = '2026-11-27';
const dog: Dog = {
  id: 'd', species: 'dog', name: 'Bella <3', birthday: '2022-03-14', breed: 'Labrador-Mischling',
  medication: '', foodType: 'Trockenfutter', foodAmount: '2 × 150 g', vet: { practice: 'Praxis Beispiel', address: 'Weg 1', phone: '000' },
  info: 'Verträgt kein Huhn.\nAngst bei Gewitter.', details: emptyDetails(), photo: '', createdAt: '', updatedAt: '',
};
const entry = (date: string, extra: Partial<DayEntry> = {}): DayEntry => ({
  id: date, dogId: 'd', date, items: [], weightKg: null, note: '', updatedAt: '', ...extra,
});

describe('PDF-Inhalte', () => {
  it('schützt Sonderzeichen', () => {
    expect(escapeHtml('<b>&"\'')).toBe('&lt;b&gt;&amp;&quot;&#39;');
  });

  it('Zeitraum: laufender Monat nur bis heute', () => {
    expect(periodLabel('2026-11', today)).toBe('1.11.–27.11.2026');
    expect(periodLabel('2026-10', today)).toBe('1.10.–31.10.2026');
  });

  it('Monatstabelle mit allen Angaben', () => {
    const html = monthReportHtml({
      dog, month: '2026-11', today,
      entries: [entry('2026-11-02', { items: [{ category: 'skin', label: 'Juckreiz' }], weightKg: 25, note: 'a<b' })],
    });
    expect(html).toContain('Bella &lt;3');
    expect(html).toContain('Labrador-Mischling · 4 Jahre');
    expect(html).toContain('Zeitraum: 1.11.–27.11.2026 · erstellt am 27.11.2026');
    expect(html).toContain('<th>Datum</th><th class="items">Ereignisse und Symptome</th><th>kg</th><th>Notiz</th>');
    expect(html).toContain('Haut &amp; Ohren: Juckreiz');
    expect(html).toContain('a&lt;b');
    expect(html).toContain('1 Tag mit Einträgen');
    expect(html).toContain('table-header-group');
    expect(html).toContain('kein Ersatz für eine tierärztliche Untersuchung');
  });

  it('Export eines Zeitraums über den Jahreswechsel', () => {
    const range = { from: '2025-11-28', to: '2026-11-27' };
    expect(rangeLabel(range)).toBe('28.11.2025–27.11.2026');
    expect(rangeLabel({ from: '2026-08-28', to: '2026-11-27' })).toBe('28.8.–27.11.2026');
    const html = rangeReportHtml({ dog, months: 12, range, today, entries: [entry('2025-12-02', { weightKg: 24 })] });
    expect(html).toContain('Felltagebuch · Übersicht · Letzte 12 Monate');
    expect(html).toContain('Zeitraum: 28.11.2025–27.11.2026');
    expect(html).toContain('<td class="date">02.12.2025</td>');
  });

  it('leerer Monat', () => {
    expect(monthReportHtml({ dog, month: '2026-09', today, entries: [] })).toContain('Keine Einträge in diesem Zeitraum.');
  });

  it('Profil mit allen Feldern', () => {
    const facts = profileFacts(dog, today);
    expect(facts.map((f) => f.label)).toEqual([
      'Geburtstag', 'Alter', 'Geschlecht', 'Rasse', 'Chip-Nummer', 'Halter*in', 'Futter', 'Futtermenge pro Tag', 'Fütterung',
      'Bekannte Krankheiten & Allergien', 'Medikamente', 'Haustierarzt', 'Notfallkontakt', 'Wichtige weitere Infos',
    ]);
    expect(facts.find((f) => f.label === 'Medikamente')?.value).toBe('–');
    expect(facts.find((f) => f.label === 'Haustierarzt')?.value).toBe('Praxis Beispiel\nWeg 1\nTel. 000');
    const html = profileHtml({ dog, today });
    expect(html).toContain('Verträgt kein Huhn.<br>Angst bei Gewitter.');
    expect(html).not.toContain('<img');
    expect(profileHtml({ dog: { ...dog, photo: 'data:image/jpeg;base64,AAA' }, today })).toContain('<img class="photo" src="data:image/jpeg;base64,AAA"');
  });

  it('Profil mit Fütterung, Medikamenten, Krankheiten und zwei Halter*innen', () => {
    const full: Dog = {
      ...dog,
      medication: 'Apoquel',
      details: {
        ...emptyDetails(),
        feedingPortions: 2,
        feedingTimes: ['07:00', '18:30'],
        medicationDose: '16 mg',
        medicationFrequency: '1 × täglich',
        conditionsStatus: 'none',
        chipNumber: '276098100000001',
        keepers: [
          { name: 'Anna Beispiel', birthday: '1985-04-02', residence: 'Köln', phone: '0221 123' },
          { name: 'Ben Beispiel', birthday: '', residence: '', phone: '' },
        ],
      },
    };
    const facts = Object.fromEntries(profileFacts(full, today).map((f) => [f.label, f.value]));
    expect(facts['Fütterung']).toBe('2 Portionen: 07:00 und 18:30 Uhr');
    expect(facts['Medikamente']).toBe('Apoquel\nDosierung: 16 mg\nHäufigkeit: 1 × täglich');
    expect(facts['Bekannte Krankheiten & Allergien']).toBe('Keine Krankheiten oder Allergien');
    expect(facts['Chip-Nummer']).toBe('276098100000001');
    expect(facts['Halter*in 1']).toBe('Anna Beispiel\ngeb. 02.04.1985\nwohnhaft in Köln\nTel. 0221 123');
    expect(facts['Halter*in 2']).toBe('Ben Beispiel');
    const unknown = { ...full, details: { ...full.details, medicationStatus: 'unknown' as const, feedingAnyTime: true } };
    const f2 = Object.fromEntries(profileFacts(unknown, today).map((f) => [f.label, f.value]));
    expect(f2['Medikamente']).toBe('Nicht bekannt');
    expect(f2['Fütterung']).toBe('2 Portionen, Uhrzeit egal');
  });

  it('Profil mit Geschlecht, "Ja" bei Medikamenten und Notfallkontakt', () => {
    const d: Dog = {
      ...dog,
      medication: 'Apoquel',
      details: {
        ...emptyDetails(),
        sex: 'female',
        neutered: true,
        medicationStatus: 'yes',
        medicationDose: '16 mg',
        conditionsStatus: 'yes',
        conditions: 'Allergie gegen Huhn',
        emergencyContact: { name: 'Carla Beispiel', address: 'Weg 2, Köln', phone: '0170 1' },
      },
    };
    const facts = Object.fromEntries(profileFacts(d, today).map((f) => [f.label, f.value]));
    expect(facts['Geschlecht']).toBe('Hündin, kastriert');
    expect(facts['Medikamente']).toBe('Apoquel\nDosierung: 16 mg');
    expect(facts['Bekannte Krankheiten & Allergien']).toBe('Allergie gegen Huhn');
    expect(facts['Notfallkontakt']).toBe('Carla Beispiel\nWeg 2, Köln\nTel. 0170 1');
  });
});
