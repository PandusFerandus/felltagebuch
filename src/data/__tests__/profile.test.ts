import { describe, expect, it } from '@jest/globals';

import { formatGermanDate, parseBirthday } from '../dates';
import { clampView, cropFromView, initialView, MAX_ZOOM, squareCrop, zoomView } from '../photo-logic';

const today = '2026-11-27';

describe('Geburtstag', () => {
  it('liest deutsche Schreibweise', () => {
    expect(parseBirthday('14.03.2022', today)).toEqual({ ok: true, value: '2022-03-14' });
    expect(parseBirthday(' 4.3.2022 ', today)).toEqual({ ok: true, value: '2022-03-04' });
    expect(parseBirthday('', today)).toEqual({ ok: true, value: '' });
    expect(parseBirthday('27.11.2026', today)).toEqual({ ok: true, value: '2026-11-27' });
  });

  it('lehnt Falsches ab', () => {
    for (const bad of ['2022-03-14', '31.02.2022', '28.11.2026', '1.1.1970', '14.03.22', 'gestern']) {
      expect(parseBirthday(bad, today).ok).toBe(false);
    }
  });

  it('zeigt deutsche Schreibweise', () => {
    expect(formatGermanDate('2022-03-04')).toBe('04.03.2022');
    expect(formatGermanDate('')).toBe('');
  });
});

describe('Profilbild', () => {
  it('schneidet quer- und hochkant mittig quadratisch zu', () => {
    expect(squareCrop(4000, 3000)).toEqual({ crop: { originX: 500, originY: 0, width: 3000, height: 3000 }, size: 512 });
    expect(squareCrop(1080, 1920)).toEqual({ crop: { originX: 0, originY: 420, width: 1080, height: 1080 }, size: 512 });
  });

  it('vergrößert kleine Bilder nicht', () => {
    expect(squareCrop(300, 400).size).toBe(300);
  });
});

describe('Ausschnitt wählen', () => {
  const W = 4000;
  const H = 3000;
  const F = 300;

  it('startet mittig und zeigt das mittlere Quadrat', () => {
    const v = initialView(W, H, F);
    expect(v.scale).toBeCloseTo(0.1);
    expect(cropFromView(v, W, H, F)).toEqual({ originX: 500, originY: 0, width: 3000, height: 3000 });
  });

  it('lässt keine leeren Ränder zu', () => {
    const v = initialView(W, H, F);
    expect(clampView({ ...v, x: 50, y: 50 }, W, H, F)).toEqual({ scale: v.scale, x: 0, y: 0 });
    const right = clampView({ ...v, x: -10000 }, W, H, F);
    expect(cropFromView(right, W, H, F)).toEqual({ originX: 1000, originY: 0, width: 3000, height: 3000 });
  });

  it('zoomt um die Mitte und begrenzt den Zoom', () => {
    const v = zoomView(initialView(W, H, F), 2, W, H, F);
    expect(cropFromView(v, W, H, F)).toEqual({ originX: 1250, originY: 750, width: 1500, height: 1500 });
    const max = zoomView(v, 100, W, H, F);
    expect(max.scale).toBeCloseTo(0.1 * MAX_ZOOM);
    expect(zoomView(v, 0.01, W, H, F).scale).toBeCloseTo(0.1);
  });

  it('bleibt bei einem schon quadratischen Bild im Bild', () => {
    const v = zoomView(initialView(512, 512, F), 1.5, 512, 512, F);
    const c = cropFromView({ ...v, x: -1000, y: -1000 }, 512, 512, F);
    expect(c.originX + c.width).toBeLessThanOrEqual(512);
    expect(c.originY + c.height).toBeLessThanOrEqual(512);
  });
});
