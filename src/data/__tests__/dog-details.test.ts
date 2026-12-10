import { describe, expect, it } from '@jest/globals';

import { emptyDetails, feedingSummary, normalizeDetails, parseTime, sexSummary } from '../dog-details';

describe('Uhrzeiten', () => {
  it('versteht verschiedene Schreibweisen', () => {
    expect(parseTime('7')).toBe('07:00');
    expect(parseTime('7:30')).toBe('07:30');
    expect(parseTime('07.30')).toBe('07:30');
    expect(parseTime('1830')).toBe('18:30');
    expect(parseTime('730')).toBe('07:30');
    expect(parseTime(' 18:00 Uhr ')).toBe('18:00');
    expect(parseTime('')).toBe('');
  });

  it('lehnt Unsinn ab', () => {
    for (const bad of ['24:00', '7:60', 'morgens', '7:5', '12345']) expect(parseTime(bad)).toBeNull();
  });
});

describe('Weitere Profilangaben', () => {
  it('ergänzt fehlende Angaben bei älteren Hunden', () => {
    expect(normalizeDetails(undefined)).toEqual(emptyDetails());
    expect(normalizeDetails(['x'])).toEqual(emptyDetails());
  });

  it('räumt ungültige Werte auf', () => {
    const d = normalizeDetails({
      feedingPortions: 3,
      feedingTimes: ['07:00', 'quatsch', '18:00', '20:00'],
      medicationStatus: 'vielleicht',
      conditionsStatus: 'unknown',
      keepers: [{ name: 'A', birthday: '01.01.1980' }, { name: 'B' }, { name: 'C' }],
    });
    expect(d.feedingTimes).toEqual(['07:00', '', '18:00']);
    expect(d.medicationStatus).toBe('');
    expect(d.conditionsStatus).toBe('unknown');
    expect(d.keepers.map((k) => k.name)).toEqual(['A', 'B']);
    expect(d.keepers[0].birthday).toBe('');
    expect(normalizeDetails({ feedingPortions: 0, feedingTimes: ['07:00'] }).feedingTimes).toEqual([]);
  });

  it('übernimmt Geschlecht, "Ja" und Notfallkontakt', () => {
    const d = normalizeDetails({
      sex: 'male',
      neutered: true,
      medicationStatus: 'yes',
      emergencyContact: { name: 'Carla', address: 42, phone: '0170' },
    });
    expect(d.sex).toBe('male');
    expect(d.neutered).toBe(true);
    expect(d.medicationStatus).toBe('yes');
    expect(d.emergencyContact).toEqual({ name: 'Carla', address: '', phone: '0170' });
    expect(normalizeDetails({ sex: 'divers', neutered: 'ja' })).toMatchObject({ sex: '', neutered: false });
    expect(sexSummary({ sex: 'female', neutered: false })).toBe('Hündin');
    expect(sexSummary({ sex: '', neutered: true })).toBe('kastriert');
  });

  it('fasst die Fütterung zusammen', () => {
    const base = emptyDetails();
    expect(feedingSummary(base)).toBe('');
    expect(feedingSummary({ ...base, feedingPortions: 1, feedingTimes: ['08:00'] })).toBe('1 Portion: 08:00 Uhr');
    expect(feedingSummary({ ...base, feedingPortions: 3, feedingTimes: ['07:00', '12:00', '19:00'] })).toBe(
      '3 Portionen: 07:00, 12:00 und 19:00 Uhr',
    );
    expect(feedingSummary({ ...base, feedingPortions: 2 })).toBe('2 Portionen');
    expect(feedingSummary({ ...base, feedingAnyTime: true })).toBe('Uhrzeit egal');
  });
});
