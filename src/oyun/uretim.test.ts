import { describe, expect, it } from 'vitest';
import { HARITA } from '../veri/harita';
import { yeniOyun, type OyunDurumu } from './durum';
import { turuBitir } from './tur';
import { eyaletUretimi, isle, uretimDegisimi } from './uretim';
import { HENUZ_KURULAMAZ, insaatEkle, insaatIptal, insaatMaliyeti, insaatSecenekleri, siradakiSeviye } from './insaat';

/** Belli bir kaynağı olan, oyuncuya ait ilk eyalet */
const kaynakliEyalet = (d: OyunDurumu, k: string) =>
  d.eyaletler.find(e => e.sahip === d.oyuncu && HARITA.eyaletler[e.id].kaynaklar.includes(k as never))!;

describe('üretim', () => {
  it('madensiz eyalet her kaynaktan 1, maden seviyesine göre fazlası', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const e = d.eyaletler.find(x => x.sahip === 'Turkey' && HARITA.eyaletler[x.id].kaynaklar.length > 0)!;
    for (const [, n] of eyaletUretimi(e)) expect(n).toBe(1);
    const k = HARITA.eyaletler[e.id].kaynaklar[0];
    const madenli = structuredClone(e);
    madenli.binalar[{ 'İnşaat Malzemeleri': 'tasOcagi', 'Demir': 'demirMadeni', 'Petrol': 'petrolKuyusu', 'Doğalgaz': 'dogalgazKuyusu', 'Uranyum': 'uranyumMadeni', 'Platin': 'platinMadeni', 'Zümrüt': 'zumrutMadeni', 'Elmas': 'elmasMadeni', 'Nadir Element': 'nadirElementMadeni' }[k]] = 3;
    expect(eyaletUretimi(madenli).find(([x]) => x === k)![1]).toBe(1 + 7);
  });

  it('ülke özelliği ve bağlılık üretimi değiştirir', () => {
    const d = yeniOyun({ oyuncu: 'Saudi Arabia' });
    const e = structuredClone(kaynakliEyalet(d, 'Petrol'));
    e.binalar.petrolKuyusu = 5; // 1 + 16 = 17, Petrol +%30
    expect(eyaletUretimi(e).find(([k]) => k === 'Petrol')![1]).toBe(Math.round(17 * 1.3));
    e.baglilik = 50;
    expect(eyaletUretimi(e).find(([k]) => k === 'Petrol')![1]).toBe(Math.round(17 * 1.3 * 0.5));
  });

  it('fabrika seviye başına 1 hammadde işler, enerjisizken 2 turda bir', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const e = d.eyaletler.find(x => x.sahip === 'Turkey')!;
    e.binalar.cipFabrikasi = 3;
    const stok = { 'Platin': 2 };
    expect(isle(d, 'Turkey', stok, 1)).toHaveLength(1);
    expect(stok).toEqual({ 'Platin': 0, 'Çip': 2 }); // hammadde yettiği kadar
    e.enerjili = false;
    const s2 = { 'Platin': 10 };
    expect(isle(d, 'Turkey', s2, 1)).toHaveLength(0);
    isle(d, 'Turkey', s2, 2);
    expect(s2).toEqual({ 'Platin': 7, 'Çip': 3 });
  });

  it('tur sonunda üretim stoğa eklenir ve tahmin tutar', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    for (const e of d.eyaletler) e.askereAlma = 0; // askere alma demiri olasılıklı, tahmin beklenen değer
    const tahmin = uretimDegisimi(d);
    const s = turuBitir(d);
    for (const [k, n] of Object.entries(tahmin)) {
      if (k === 'Altın') continue;
      expect(s.ulkeler.Turkey.stok[k as 'Demir']).toBe((d.ulkeler.Turkey.stok[k as 'Demir'] ?? 0) + n);
    }
    expect(s.rapor.some(r => r.metin.startsWith('Üretim:'))).toBe(true);
  });
});

describe('üretim sırası', () => {
  it('maden sadece kaynağı olan eyalette, kurulamayanlar listede yok', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    for (const e of d.eyaletler.filter(x => x.sahip === 'Turkey')) {
      const kaynaklar = HARITA.eyaletler[e.id].kaynaklar;
      for (const s of insaatSecenekleri(d, 'Turkey', e.id)) {
        expect(HENUZ_KURULAMAZ.has(s.bina.id)).toBe(false);
        if (s.bina.gerekenKaynak) expect(kaynaklar).toContain(s.bina.gerekenKaynak);
      }
    }
    expect(insaatSecenekleri(d, 'Turkey', d.ulkeler.Greece.baskent)).toEqual([]);
  });

  it('ekleme malzemeyi öder, seviyeler sırayla artar, iptal iade eder', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const id = d.ulkeler.Turkey.baskent;
    const e = d.eyaletler[id];
    expect(siradakiSeviye(e, 'tarim')).toBe(2);
    insaatEkle(d, 'Turkey', id, 'tarim'); // Sv 2: 20
    insaatEkle(d, 'Turkey', id, 'hastane'); // Sv 1: 10
    insaatEkle(d, 'Turkey', id, 'tarim'); // Sv 3: 30
    expect(d.ulkeler.Turkey.stok['İnşaat Malzemeleri']).toBe(100 - 60);
    expect(e.insaatSirasi.map(i => `${i.bina}${i.seviye}`)).toEqual(['tarim2', 'hastane1', 'tarim3']);
    // Tarım 2 çıkarılırsa Tarım 3 de çıkar
    expect(insaatIptal(d, 'Turkey', id, 0)).toBe(50);
    expect(e.insaatSirasi.map(i => i.bina)).toEqual(['hastane']);
    expect(d.ulkeler.Turkey.stok['İnşaat Malzemeleri']).toBe(90);
  });

  it('malzeme yetmezse ve en yüksek seviyede eklenemez', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const id = d.ulkeler.Turkey.baskent;
    d.ulkeler.Turkey.stok['İnşaat Malzemeleri'] = 5;
    expect(() => insaatEkle(d, 'Turkey', id, 'hastane')).toThrow('yetmiyor');
    d.ulkeler.Turkey.stok['İnşaat Malzemeleri'] = 1000;
    insaatEkle(d, 'Turkey', id, 'hastane');
    expect(() => insaatEkle(d, 'Turkey', id, 'hastane')).toThrow('En yüksek');
  });

  it('bina maliyeti özelliği: Almanya -%10', () => {
    expect(insaatMaliyeti('Germany', 3)).toBe(27);
    expect(insaatMaliyeti('Turkey', 3)).toBe(30);
  });

  it('aynı anda tek inşaat ilerler; süre dolunca bina kurulur', () => {
    let d = yeniOyun({ oyuncu: 'Turkey' });
    const id = d.ulkeler.Turkey.baskent;
    insaatEkle(d, 'Turkey', id, 'hastane');
    insaatEkle(d, 'Turkey', id, 'kale');
    for (let i = 0; i < 4; i++) d = turuBitir(d);
    expect(d.eyaletler[id].binalar.hastane).toBeUndefined();
    expect(d.eyaletler[id].insaatSirasi.map(x => x.kalanTur)).toEqual([1, 5]);
    d = turuBitir(d);
    expect(d.eyaletler[id].binalar.hastane).toBe(1);
    expect(d.eyaletler[id].insaatSirasi.map(x => x.kalanTur)).toEqual([5]);
    expect(d.rapor.some(r => r.metin.includes('Hastane tamamlandı'))).toBe(true);
  });
});
