import { describe, expect, it } from 'vitest';
import { OYNANABILIR_ULKELER } from '../veri/ulkeler';
import { yeniOyun } from './durum';
import { turuBitir } from './tur';
import { eyaletGidaUretimi, gidaDengesi, gidaTuketimi, nufusArtisOrani } from './gida';

describe('gıda ve nüfus', () => {
  const d = yeniOyun({ oyuncu: 'Turkey' });
  // Askere alma nüfusu düşürmesin
  for (const e of d.eyaletler) e.askereAlma = 0;

  it('üretim tablosu ve tüketim: 10 milyon kişi başına 1', () => {
    const e = structuredClone(d.eyaletler[d.ulkeler.Turkey.baskent]);
    e.binalar.tarim = 3; e.binalar.hayvancilik = 10;
    expect(eyaletGidaUretimi(e)).toBe(13 + 76);
    e.baglilik = 50;
    expect(eyaletGidaUretimi(e)).toBe(Math.round(89 / 2));
    expect(gidaTuketimi(64000)).toBe(6);
    expect(gidaTuketimi(1263000)).toBe(126);
  });

  it('hiçbir oynanabilir ülke kıtlıkla başlamaz', () => {
    for (const u of OYNANABILIR_ULKELER) {
      const g = gidaDengesi(d, u.anahtar);
      expect(g.uretim, u.anahtar).toBeGreaterThanOrEqual(g.tuketim);
    }
    // Türkiye'ye dokunulmaz: Tarım 1 + Hayvancılık 1, 3 eyalet
    expect(gidaDengesi(d, 'Turkey')).toEqual({ uretim: 18, tuketim: 6, net: 12 });
  });

  it('gıda yeterse nüfus artar, stok net kadar değişir', () => {
    const s = turuBitir(d);
    expect(s.ulkeler.Turkey.stok['Gıda']).toBe(50 + 12);
    const once = d.eyaletler.filter(e => e.sahip === 'Turkey').reduce((t, e) => t + e.nufusBin, 0);
    const sonra = s.eyaletler.filter(e => e.sahip === 'Turkey').reduce((t, e) => t + e.nufusBin, 0);
    expect(sonra - once).toBeGreaterThanOrEqual(62);
    expect(sonra - once).toBeLessThanOrEqual(66);
    for (const e of s.eyaletler) expect(Number.isInteger(e.nufusBin)).toBe(true);
  });

  it('kıtlıkta stok 0 kalır, nüfus azalır ve uyarı çıkar', () => {
    const k = structuredClone(d);
    k.ulkeler.Turkey.stok['Gıda'] = 0;
    for (const e of k.eyaletler) if (e.sahip === 'Turkey') { e.binalar.tarim = 0; e.binalar.hayvancilik = 0; }
    const s = turuBitir(k);
    expect(s.ulkeler.Turkey.stok['Gıda']).toBe(0);
    const once = k.eyaletler.filter(e => e.sahip === 'Turkey').reduce((t, e) => t + e.nufusBin, 0);
    const sonra = s.eyaletler.filter(e => e.sahip === 'Turkey').reduce((t, e) => t + e.nufusBin, 0);
    expect(once - sonra).toBeGreaterThanOrEqual(638); // %1
    expect(once - sonra).toBeLessThanOrEqual(642);
    expect(s.rapor.some(r => r.tip === 'uyari' && r.metin.startsWith('Kıtlık'))).toBe(true);
  });

  it('hastane ve ülke özelliği nüfus artışını hızlandırır', () => {
    const e = structuredClone(d.eyaletler[d.ulkeler.Turkey.baskent]);
    const temel = nufusArtisOrani(e);
    e.binalar.hastane = 1;
    expect(nufusArtisOrani(e)).toBeCloseTo(temel * 1.05);
    const m = yeniOyun({ oyuncu: 'Mexico' });
    expect(nufusArtisOrani(m.eyaletler[m.ulkeler.Mexico.baskent])).toBeCloseTo(temel * 1.05);
  });

  it('aynı tohumla aynı nüfus', () => {
    expect(turuBitir(d).eyaletler.map(e => e.nufusBin)).toEqual(turuBitir(d).eyaletler.map(e => e.nufusBin));
  });
});
