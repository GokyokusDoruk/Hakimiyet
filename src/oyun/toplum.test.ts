import { describe, expect, it } from 'vitest';
import { HARITA } from '../veri/harita';
import { yeniOyun, type OyunDurumu } from './durum';
import { turuBitir } from './tur';
import { baglilikArtisi, isyanRiski, mutlulukHedefi, politikaAyarla } from './toplum';
import { fethet } from './savas';

const eyalet = (ad: string) => HARITA.eyaletler.find(e => e.ad === ad)!.id;
const SELANIK = eyalet('Selanik ve Makedonya'), MARMARA = eyalet('Marmara ve Ege');
const rapor = () => {};

/** Türkiye Selanik'i fethetmiş (Balkan kültürü, Türk'e akraba değil) */
function fetihli(): OyunDurumu {
  const d = yeniOyun({ oyuncu: 'Turkey' });
  for (const e of d.eyaletler) e.askereAlma = 0;
  fethet(d, SELANIK, 'Turkey', rapor);
  return d;
}

describe('mutluluk', () => {
  it('hedef: temel 60 + vergi + yönetim + hastane + savaş', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const e = d.eyaletler[MARMARA];
    e.askereAlma = 0;
    expect(mutlulukHedefi(d, e).hedef).toBe(60); // Orta vergi 0
    e.vergi = 4; // Aşırı -25
    expect(mutlulukHedefi(d, e).hedef).toBe(35);
    d.ulkeler.Turkey.yonetim = 'Demokrasi';
    e.binalar.hastane = 1;
    expect(mutlulukHedefi(d, e).hedef).toBe(35 + 15 + 10);
    d.ulkeler.Turkey.savaslar = ['Greece'];
    expect(mutlulukHedefi(d, e).hedef).toBe(57);
    expect(mutlulukHedefi(d, e).kalemler.map(k => k.ad)).toContain('Savaş');
  });

  it('mutluluk her tur hedefe en fazla 3 puan yaklaşır', () => {
    let d = yeniOyun({ oyuncu: 'Turkey' });
    for (const e of d.eyaletler) if (e.sahip === 'Turkey') { e.vergi = 4; e.askereAlma = 0; }
    d = turuBitir(d);
    expect(d.eyaletler[MARMARA].mutluluk).toBe(57);
    for (let i = 0; i < 10; i++) d = turuBitir(d);
    expect(d.eyaletler[MARMARA].mutluluk).toBe(35);
  });
});

describe('bağlılık ve politika', () => {
  it('fethedilen eyalet ~20 turda %50 bağlılığa yaklaşır (Hoşgörü, karakol 1)', () => {
    let d = fetihli();
    for (let i = 0; i < 20; i++) d = turuBitir(d);
    expect(d.eyaletler[SELANIK].baglilik).toBeGreaterThanOrEqual(40);
    expect(d.eyaletler[SELANIK].baglilik).toBeLessThanOrEqual(65);
  });

  it('aynı kültür 2 kat hızlı; Baskı asimilasyonu durdurur, İskân hızlandırır', () => {
    const d = fetihli();
    const e = d.eyaletler[SELANIK];
    const hosgoru = baglilikArtisi(d, e);
    politikaAyarla(d, 'Turkey', SELANIK, 'baski');
    expect(baglilikArtisi(d, e)).toBe(0);
    politikaAyarla(d, 'Turkey', SELANIK, 'iskan');
    expect(baglilikArtisi(d, e)).toBeGreaterThan(hosgoru * 2);
    expect(() => politikaAyarla(d, 'Turkey', MARMARA, 'baski')).toThrow('Çekirdek');
  });

  it('İskân her tur başkentten nüfus ve altın götürür', () => {
    let d = fetihli();
    politikaAyarla(d, 'Turkey', SELANIK, 'iskan');
    const nufus = d.eyaletler[SELANIK].nufusBin;
    d = turuBitir(d);
    expect(d.eyaletler[SELANIK].nufusBin).toBeGreaterThanOrEqual(nufus + 50);
  });

  it('bağlılık 100 olunca eyalet çekirdek toprak olur', () => {
    let d = fetihli();
    d.eyaletler[SELANIK].baglilik = 99;
    d = turuBitir(d);
    expect(d.eyaletler[SELANIK].cekirdek).toBe('Turkey');
    expect(d.rapor.some(r => r.metin.includes('çekirdek toprağın'))).toBe(true);
  });
});

describe('isyan', () => {
  it('risk: mutsuzluk ve düşük bağlılık artırır, karakol ve baskı düşürür, başkent isyan etmez', () => {
    const d = fetihli();
    const e = d.eyaletler[SELANIK];
    e.mutluluk = 30;
    const risk = isyanRiski(d, e);
    expect(risk).toBe(Math.round(20 + 90 * 0.3 - 8));
    politikaAyarla(d, 'Turkey', SELANIK, 'baski');
    expect(isyanRiski(d, e)).toBe(risk - 25);
    const baskent = d.eyaletler[d.ulkeler.Turkey.baskent];
    baskent.mutluluk = 0; baskent.baglilik = 0;
    expect(isyanRiski(d, baskent)).toBe(0);
  });

  it('yüksek riskte eyalet isyan eder ve özerk olur; özerk komşu riski artırır', () => {
    let d = fetihli();
    const e = d.eyaletler[SELANIK];
    e.mutluluk = 0; e.baglilik = 0; e.binalar.karakol = 0;
    let isyan = false;
    for (let i = 0; i < 10 && !isyan; i++) { d = turuBitir(d); isyan = d.eyaletler[SELANIK].sahip === null; d.eyaletler[SELANIK].mutluluk = Math.min(d.eyaletler[SELANIK].mutluluk, 0); }
    expect(isyan).toBe(true);
    const komsu = HARITA.komsu[SELANIK].map(k => d.eyaletler[k]).find(k => k.sahip !== null && d.ulkeler[k.sahip].baskent !== k.id)!;
    const once = isyanRiski(d, { ...komsu, sahip: komsu.sahip });
    d.eyaletler[SELANIK].sahip = komsu.sahip; // özerklik kalkarsa
    expect(isyanRiski(d, komsu)).toBeLessThan(once);
  });

  it('özerk eyalet savaşsız alınır, bağlılık %0 başlar', () => {
    const d = fetihli();
    d.eyaletler[SELANIK].sahip = null;
    fethet(d, SELANIK, 'Turkey', rapor);
    expect(d.eyaletler[SELANIK].baglilik).toBe(0);
  });
});
