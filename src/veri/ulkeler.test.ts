import { describe, expect, it } from 'vitest';
import { HARITA, eyaletlerOf } from './harita';
import { KULTURLER, asimilasyonCarpani } from './kultur';
import { OYNANABILIR_ULKELER } from './ulkeler';
import { baskentEyaleti, eyaletNufuslariBin, izdusum, baslangicStoku, baslangicOrdusuBin, NUFUS_PAYI } from './baslangic';
import { BINALAR, MADEN_BINASI, KAYNAK_DEGERI, TEKNOLOJI } from './tablolar';
import { DOGAL_KAYNAKLAR } from './harita';

describe('oynanabilir ülkeler', () => {
  it('tam 100 ülke, anahtarlar tekil', () => {
    expect(OYNANABILIR_ULKELER).toHaveLength(100);
    expect(new Set(OYNANABILIR_ULKELER.map(u => u.anahtar)).size).toBe(100);
  });

  it('her ülke haritada var, en az bir eyaleti ve geçerli kültürü var', () => {
    for (const u of OYNANABILIR_ULKELER) {
      expect(HARITA.ulkeler[u.anahtar], u.anahtar).toBeDefined();
      expect(eyaletlerOf(u.anahtar).length, u.anahtar).toBeGreaterThan(0);
      expect(KULTURLER as readonly string[]).toContain(HARITA.ulkeler[u.anahtar].kultur);
    }
  });

  it('her ülkenin özelliği, en az bir etkisi ve başkenti var', () => {
    for (const u of OYNANABILIR_ULKELER) {
      expect(u.ozellik.ad.length, u.anahtar).toBeGreaterThan(0);
      expect(Object.keys(u.ozellik.etkiler).length, u.anahtar).toBeGreaterThan(0);
      expect(u.nufusBin, u.anahtar).toBeGreaterThan(0);
      expect(Number.isInteger(u.nufusBin)).toBe(true);
    }
  });

  it('başkent kendi ülkesinin eyaletinde, çoğu başkent eyaletin sınırları içinde', () => {
    let icinde = 0;
    for (const u of OYNANABILIR_ULKELER) {
      const e = baskentEyaleti(u.anahtar);
      expect(e.ulke).toBe(u.anahtar);
      const [x, y] = izdusum(u.baskent.lon, u.baskent.lat);
      if (Math.hypot(e.x - x, e.y - y) < 200) icinde++;
    }
    expect(icinde).toBeGreaterThanOrEqual(98);
  });

  it('bilinen başkent eyaletleri', () => {
    expect(baskentEyaleti('Turkey').ad).toBe('İç Anadolu');
    expect(baskentEyaleti('Russia').ad).toBe('Moskova');
  });

  it('izdüşüm harita aracıyla aynı: eyalet merkezi geri hesaplanınca yerine düşer', () => {
    for (const e of HARITA.eyaletler.slice(0, 50)) {
      const [x, y] = izdusum(e.lon, e.lat);
      expect(Math.abs(x - e.x)).toBeLessThan(2);
      expect(Math.abs(y - e.y)).toBeLessThan(2);
    }
  });

  it('eyalet nüfusları tam sayı ve toplamı ülke nüfusuna eşit', () => {
    for (const u of OYNANABILIR_ULKELER) {
      const n = [...eyaletNufuslariBin(u.anahtar).values()];
      expect(n.every(Number.isInteger)).toBe(true);
      expect(n.every(v => v >= 0)).toBe(true);
      expect(n.reduce((a, b) => a + b, 0)).toBe(u.nufusBin);
    }
  });

  it('nüfus payı tablosu: her ülkenin bütün eyaletleri listede, fazlası yok', () => {
    for (const [ulke, paylar] of Object.entries(NUFUS_PAYI)) {
      const adlar = eyaletlerOf(ulke).map(e => e.ad).sort();
      expect(Object.keys(paylar).sort(), ulke).toEqual(adlar);
    }
  });

  it('başlangıç stokları ve ordu tam sayı', () => {
    for (const u of OYNANABILIR_ULKELER) {
      expect(Object.values(baslangicStoku(u.anahtar)).every(Number.isInteger)).toBe(true);
      expect(Number.isInteger(baslangicOrdusuBin(u.anahtar))).toBe(true);
    }
  });
});

describe('kültür', () => {
  it('asimilasyon çarpanları', () => {
    expect(asimilasyonCarpani('Türk', 'Türk')).toBe(2);
    expect(asimilasyonCarpani('Fars', 'Türk')).toBe(1.3);
    expect(asimilasyonCarpani('Türk', 'Hint')).toBe(1);
  });
});

describe('tablolar', () => {
  it('her doğal kaynağın bir madeni ve takas değeri var', () => {
    const idler = new Set(BINALAR.map(b => b.id));
    for (const k of DOGAL_KAYNAKLAR) {
      expect(idler.has(MADEN_BINASI[k]), k).toBe(true);
      expect(KAYNAK_DEGERI[k], k).toBeGreaterThan(0);
    }
  });

  it('bina ve teknoloji kimlikleri tekil', () => {
    expect(new Set(BINALAR.map(b => b.id)).size).toBe(BINALAR.length);
    expect(new Set(TEKNOLOJI.map(t => t.id)).size).toBe(TEKNOLOJI.length);
  });
});
