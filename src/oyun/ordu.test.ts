import { describe, expect, it } from 'vitest';
import { HARITA } from '../veri/harita';
import { yeniOyun, type OyunDurumu } from './durum';
import { turuBitir } from './tur';
import {
  adimTuru, askerDemiri, gidilebilirEyaletler, askerHedefi, askereAlmaAyarla, askereAlmaBeklentisi, gucCarpani, orduBirlestir, orduBol,
  orduPetrolu, rotaBul, yuruyusEmri,
} from './ordu';

const turkOrdusu = (d: OyunDurumu) => d.ordular.find(o => o.sahip === 'Turkey')!;
const id = (d: OyunDurumu, ad: string) => HARITA.eyaletler.find(e => e.ad === ad && d.eyaletler[e.id].sahip === 'Turkey')!.id;
const nufus = (d: OyunDurumu) => d.eyaletler.filter(e => e.sahip === 'Turkey').reduce((s, e) => s + e.nufusBin, 0);

describe('askere alma', () => {
  it('hedef: nüfusun binde 5 / 10 / 30 / 50; başlangıç ordusu alınmış sayılır', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const e = d.eyaletler[d.ulkeler.Turkey.baskent];
    const toplam = e.nufusBin + e.alinanAskerBin;
    expect(e.alinanAskerBin).toBe(Math.round(e.nufusBin * 0.004));
    expect(askerHedefi(d, e)).toBe(Math.round(toplam * 0.005)); // Gönüllü
    askereAlmaAyarla(d, 'Turkey', e.id, 4);
    expect(askerHedefi(d, e)).toBe(Math.round(toplam * 0.05));
    d.ulkeler.Turkey.yonetim = 'Otoriter';
    expect(askerHedefi(d, e)).toBe(Math.round(toplam * 0.1));
    expect(askereAlmaBeklentisi(d, e)).toBeCloseTo((askerHedefi(d, e) - e.alinanAskerBin) * 0.1);
    expect(() => askereAlmaAyarla(d, 'Turkey', e.id, 5)).toThrow();
  });

  it('yeni asker nüfustan düşer, demir harcar ve başkentteki orduya katılır', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    for (const e of d.eyaletler) if (e.sahip === 'Turkey') e.askereAlma = 4;
    const ordu = turkOrdusu(d).askerBin, demir = d.ulkeler.Turkey.stok['Demir']!;
    const s = turuBitir(d);
    const yeni = turkOrdusu(s).askerBin - ordu;
    expect(yeni).toBeGreaterThan(100);
    expect(s.ulkeler.Turkey.stok['Demir']).toBeLessThan(demir + 3);
    expect(demir + 3 - s.ulkeler.Turkey.stok['Demir']!).toBeGreaterThanOrEqual(askerDemiri(yeni) - 3);
    expect(s.rapor.some(r => r.metin.startsWith('Askere alındı'))).toBe(true);
  });

  it('demir yetmezse demirin yettiği kadar asker alınır', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    for (const e of d.eyaletler) if (e.sahip === 'Turkey') e.askereAlma = 4;
    d.ulkeler.Turkey.stok['Demir'] = 2; // 10 bin asker
    for (const e of d.eyaletler) if (e.sahip === 'Turkey') { delete e.binalar.demirMadeni; }
    const ordu = turkOrdusu(d).askerBin;
    const s = turuBitir(d);
    expect(turkOrdusu(s).askerBin - ordu).toBeLessThanOrEqual(10 + 5); // tur içinde üretilen demir de var
    expect(s.rapor.some(r => r.tip === 'uyari' && r.metin.includes('Demir yetmediği'))).toBe(true);
  });

  it('"Yok" seviyesinde asker alınmaz, nüfus sadece büyür', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    for (const e of d.eyaletler) e.askereAlma = 0;
    const s = turuBitir(d);
    expect(turkOrdusu(s).askerBin).toBe(turkOrdusu(d).askerBin);
    expect(nufus(s)).toBeGreaterThan(nufus(d));
  });
});

describe('ordu emirleri', () => {
  it('bölme ve birleştirme: her parça en az 10 bin', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const o = turkOrdusu(d);
    const yeni = orduBol(d, 'Turkey', o.id, 56);
    expect([o.askerBin, yeni.askerBin]).toEqual([200, 56]);
    expect(() => orduBol(d, 'Turkey', o.id, 9)).toThrow();
    expect(() => orduBol(d, 'Turkey', yeni.id, 50)).toThrow();
    const ana = orduBirlestir(d, 'Turkey', o.eyalet)!;
    expect(ana.askerBin).toBe(256);
    expect(d.ordular.filter(x => x.sahip === 'Turkey')).toHaveLength(1);
  });

  it('gidilebilir eyaletler: barışta kendi toprakları, savaşta düşmanınkiler de', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const bas = d.ulkeler.Turkey.baskent;
    const g = gidilebilirEyaletler(d, 'Turkey', bas);
    expect(g.sort()).toEqual(d.eyaletler.filter(e => e.sahip === 'Turkey' && e.id !== bas).map(e => e.id).sort());
    d.ulkeler.Turkey.savaslar.push('Greece'); d.ulkeler.Greece.savaslar.push('Turkey');
    expect(gidilebilirEyaletler(d, 'Turkey', bas)).toContain(d.ulkeler.Greece.baskent);
  });

  it('rota sadece kendi topraklarından geçer', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const marmara = id(d, 'Marmara ve Ege'), dogu = id(d, 'Doğu Anadolu');
    expect(rotaBul(d, 'Turkey', marmara, dogu)).toEqual([d.ulkeler.Turkey.baskent, dogu]);
    expect(rotaBul(d, 'Turkey', marmara, d.ulkeler.Greece.baskent)).toBeNull();
  });

  it('tam petrolle eyalet başına 1 tur yürür ve petrol yakar', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const o = turkOrdusu(d);
    const hedef = id(d, 'Doğu Anadolu');
    yuruyusEmri(d, 'Turkey', o.id, hedef);
    expect(orduPetrolu(o)).toBe(6); // 256B / 50, yukarı
    const s = turuBitir(d);
    expect(turkOrdusu(s).eyalet).toBe(hedef);
    expect(turkOrdusu(s).rota).toBeUndefined();
    expect(s.rapor.some(r => r.metin.includes('eyaletine vardı'))).toBe(true);
  });

  it('petrolsüz ordu 3 turda bir eyalet geçer, gücü yarıya iner', () => {
    expect(adimTuru(1)).toBe(1);
    expect(adimTuru(0.5)).toBe(2);
    expect(adimTuru(0)).toBe(3);
    expect(gucCarpani(0)).toBe(0.5);
    expect(gucCarpani(1)).toBe(1);
    let d = yeniOyun({ oyuncu: 'Turkey' });
    d.ulkeler.Turkey.stok['Petrol'] = 0;
    for (const e of d.eyaletler) if (e.sahip === 'Turkey') { e.askereAlma = 0; }
    const hedef = id(d, 'Doğu Anadolu');
    yuruyusEmri(d, 'Turkey', turkOrdusu(d).id, hedef);
    d = turuBitir(d);
    expect(d.ulkeler.Turkey.petrolOrani).toBeLessThan(1);
    expect(turkOrdusu(d).eyalet).not.toBe(hedef);
    d = turuBitir(d);
    d = turuBitir(d);
    expect(turkOrdusu(d).eyalet).toBe(hedef);
  });
});
