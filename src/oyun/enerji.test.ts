import { describe, expect, it } from 'vitest';
import { OYNANABILIR_ULKELER } from '../veri/ulkeler';
import { yeniOyun, type OyunDurumu } from './durum';
import { turuBitir } from './tur';
import { enerjiAyarla, enerjiIhtiyaci, enerjiPlanla, petrolPayiAyarla } from './enerji';

const turkiye = (d: OyunDurumu) => d.eyaletler.filter(e => e.sahip === 'Turkey');
/** Türkiye'nin rüzgar ve barajlarını sıfırlar; enerji sadece verilen yakıtlı kaynaklardan gelsin. */
function enerjisiz(): OyunDurumu {
  const d = yeniOyun({ oyuncu: 'Turkey' });
  for (const e of turkiye(d)) { delete e.binalar.ruzgar; delete e.binalar.baraj; }
  return d;
}

describe('enerji', () => {
  it('ihtiyaç: nüfus (10 milyona 1, en az 1) + binalar', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const e = structuredClone(d.eyaletler[d.ulkeler.Turkey.baskent]); // 19,2 milyon
    e.binalar = {};
    expect(enerjiIhtiyaci(e)).toBe(2);
    e.binalar = { cipFabrikasi: 3, hastane: 1, tarim: 5 };
    expect(enerjiIhtiyaci(e)).toBe(2 + 6 + 2);
    e.nufusBin = 300;
    e.binalar = {};
    expect(enerjiIhtiyaci(e)).toBe(1);
  });

  it('her oynanabilir ülke enerjisi yeterek başlar', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    for (const u of OYNANABILIR_ULKELER) {
      const p = enerjiPlanla(d, u.anahtar);
      expect(p.karsilanan, u.anahtar).toBe(p.ihtiyac);
    }
    expect(turkiye(d).every(e => e.enerjili)).toBe(true);
  });

  it('yetmezse önce başkent beslenir; yakıt sadece gerektiği kadar yakılır', () => {
    const d = enerjisiz();
    const baskent = d.eyaletler[d.ulkeler.Turkey.baskent];
    baskent.binalar.dogalgazRafinerisi = 1; // 2 doğalgaz → 8 enerji
    d.ulkeler.Turkey.stok['Doğalgaz'] = 1; // sadece 4 enerjilik yakıt
    const p = enerjiPlanla(d, 'Turkey');
    expect(p.kapasite).toBe(4);
    // Başkent (2) önce, sonra sığan Doğu Anadolu (2); Marmara (3) karanlıkta kalır
    expect([...p.enerjili][0]).toBe(baskent.id);
    expect(p.karsilanan).toBe(4);
    const s = turuBitir(d);
    expect(s.ulkeler.Turkey.stok['Doğalgaz']).toBe(0); // 4 enerji için 1 doğalgaz
    expect(s.eyaletler.filter(e => e.sahip === 'Turkey' && !e.enerjili).length).toBe(1);
    expect(s.rapor.some(r => r.tip === 'uyari' && r.metin.startsWith('Enerji yetmedi'))).toBe(true);
  });

  it('nükleer: 1 uranyum 30 enerji', () => {
    const d = enerjisiz();
    d.eyaletler[d.ulkeler.Turkey.baskent].binalar.nukleerSantral = 2;
    d.ulkeler.Turkey.stok['Uranyum'] = 5;
    const p = enerjiPlanla(d, 'Turkey');
    expect(p.kapasite).toBe(60);
    expect(p.karsilanan).toBe(p.ihtiyac);
    expect(p.kaynaklar.find(k => k.yakit === 'Uranyum')!.yakilan).toBe(1);
  });

  it('petrol payı: stoğun en fazla o kadarı, 1 petrol 2 enerji', () => {
    const d = enerjisiz();
    expect(enerjiPlanla(d, 'Turkey').kapasite).toBe(0);
    petrolPayiAyarla(d, 'Turkey', 50); // 20 petrolün 10'u → 20 enerji
    const p = enerjiPlanla(d, 'Turkey');
    expect(p.kapasite).toBe(20);
    expect(p.karsilanan).toBe(p.ihtiyac);
    const s = turuBitir(d);
    expect(s.ulkeler.Turkey.stok['Petrol']).toBeLessThan(20 + 3);
    expect(() => petrolPayiAyarla(d, 'Turkey', 120)).toThrow();
  });

  it('enerjisi kesilen eyalet beslenmez, enerjiyi geri verir', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const id = turkiye(d).find(e => e.id !== d.ulkeler.Turkey.baskent)!.id;
    enerjiAyarla(d, 'Turkey', id, false);
    expect(d.eyaletler[id].enerjili).toBe(false);
    expect(enerjiPlanla(d, 'Turkey').ihtiyac).toBeLessThan(enerjiPlanla(yeniOyun({ oyuncu: 'Turkey' }), 'Turkey').ihtiyac);
    enerjiAyarla(d, 'Turkey', id, true);
    expect(d.eyaletler[id].enerjili).toBe(true);
    expect(() => enerjiAyarla(d, 'Turkey', d.ulkeler.Greece.baskent, false)).toThrow();
  });
});
