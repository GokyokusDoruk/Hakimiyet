import { describe, expect, it } from 'vitest';
import { yeniOyun, type OyunDurumu } from './durum';
import { turuBitir } from './tur';
import { orduBakimi } from './ekonomi';
import { eyaletUretimi } from './uretim';
import { insaatMaliyeti } from './insaat';
import {
  aktifArastirmalar, arastirmaCikar, arastirmaEkle, arastirmaHizi, arastirmaOneAl, arastirmaYuvasi, dalBilgisi, tek,
  TEKNOLOJI_ANAHTARLARI,
} from './teknoloji';

const oyun = () => { const d = yeniOyun({ oyuncu: 'Turkey' }); for (const e of d.eyaletler) e.askereAlma = 0; return d; };
const turlar = (d: OyunDurumu, n: number) => { for (let i = 0; i < n; i++) d = turuBitir(d); return d; };

describe('araştırma', () => {
  it('anahtarlar: alt dalı olanlar alt dal başına', () => {
    expect(TEKNOLOJI_ANAHTARLARI).toContain('askeri');
    expect(TEKNOLOJI_ANAHTARLARI).toContain('kaynak/Demir');
    expect(TEKNOLOJI_ANAHTARLARI).not.toContain('kaynak');
    expect(() => dalBilgisi('kaynak')).toThrow();
    expect(dalBilgisi('refah/Bilgisayar').ad).toBe('Refah: Bilgisayar');
  });

  it('yuva: 1 temel + eğitim binası başına 1 + Demokrasi 2', () => {
    const d = oyun();
    expect(arastirmaYuvasi(d, 'Turkey')).toBe(1);
    d.eyaletler[d.ulkeler.Turkey.baskent].binalar.egitim = 1;
    expect(arastirmaYuvasi(d, 'Turkey')).toBe(2);
    d.ulkeler.Turkey.yonetim = 'Demokrasi';
    expect(arastirmaYuvasi(d, 'Turkey')).toBe(4);
  });

  it('dal seviyesi 10 tur, kaynak alt dalı 5 tur; yuva kadarı aynı anda ilerler', () => {
    let d = oyun();
    arastirmaEkle(d, 'Turkey', 'askeri');
    arastirmaEkle(d, 'Turkey', 'kaynak/Demir');
    expect(aktifArastirmalar(d, 'Turkey').map(a => a.anahtar)).toEqual(['askeri']);
    d = turlar(d, 9);
    expect(tek(d, 'Turkey', 'askeri')).toBe(0);
    d = turlar(d, 1);
    expect(tek(d, 'Turkey', 'askeri')).toBe(1);
    expect(d.rapor.some(r => r.metin.startsWith('Araştırma tamamlandı'))).toBe(true);
    d = turlar(d, 5);
    expect(tek(d, 'Turkey', 'kaynak/Demir')).toBe(1);
    expect(d.ulkeler.Turkey.arastirmaSirasi).toEqual([]);
  });

  it('Eğitim dalı araştırmayı hızlandırır', () => {
    const d = oyun();
    expect(arastirmaHizi(d, 'Turkey')).toBe(1);
    d.ulkeler.Turkey.teknoloji.egitim = 2;
    expect(arastirmaHizi(d, 'Turkey')).toBe(1.5);
  });

  it('4. seviye 5, 5. seviye 10 nadir element ister; yoksa bekler, sıradaki geçer', () => {
    let d = oyun();
    d.ulkeler.Turkey.teknoloji.askeri = 3;
    d.ulkeler.Turkey.stok['Nadir Element'] = 0;
    arastirmaEkle(d, 'Turkey', 'askeri');
    arastirmaEkle(d, 'Turkey', 'sanayi');
    const aktif = aktifArastirmalar(d, 'Turkey');
    expect(aktif[0].bekliyor).toContain('5 nadir element');
    expect(aktif[1].anahtar).toBe('sanayi');
    d.ulkeler.Turkey.stok['Nadir Element'] = 7;
    d = turuBitir(d);
    expect(d.ulkeler.Turkey.stok['Nadir Element']).toBeLessThanOrEqual(2 + 3); // 5 harcandı (+üretim)
    expect(d.ulkeler.Turkey.arastirmaIlerlemesi.askeri).toBe(1);
  });

  it('en yüksek seviyeden fazlası eklenemez; çıkarınca sonraki seviyeler de çıkar, nadir iade', () => {
    const d = oyun();
    d.ulkeler.Turkey.teknoloji.askeri = 3;
    d.ulkeler.Turkey.stok['Nadir Element'] = 20;
    arastirmaEkle(d, 'Turkey', 'askeri');
    arastirmaEkle(d, 'Turkey', 'askeri');
    expect(() => arastirmaEkle(d, 'Turkey', 'askeri')).toThrow('En yüksek');
    arastirmaEkle(d, 'Turkey', 'sanayi');
    arastirmaOneAl(d, 'Turkey', 2);
    expect(d.ulkeler.Turkey.arastirmaSirasi).toEqual(['askeri', 'sanayi', 'askeri']);
    d.ulkeler.Turkey.arastirmaIlerlemesi.askeri = 3;
    d.ulkeler.Turkey.stok['Nadir Element'] = 15;
    arastirmaCikar(d, 'Turkey', 0);
    expect(d.ulkeler.Turkey.arastirmaSirasi).toEqual(['sanayi']);
    expect(d.ulkeler.Turkey.stok['Nadir Element']).toBe(20);
  });
});

describe('teknoloji etkileri', () => {
  it('Askerî ordu bakımını, Sanayi inşaat ihtiyacını, Kaynak üretimi değiştirir', () => {
    const d = oyun();
    const bakim = orduBakimi(d, 'Turkey').altin;
    d.ulkeler.Turkey.teknoloji.askeri = 2;
    expect(orduBakimi(d, 'Turkey').altin).toBe(Math.round(bakim * 0.8));
    expect(insaatMaliyeti('Turkey', 3, d)).toBe(30);
    d.ulkeler.Turkey.teknoloji.sanayi = 5;
    expect(insaatMaliyeti('Turkey', 3, d)).toBe(15);
    const e = d.eyaletler.find(x => x.sahip === 'Turkey' && eyaletUretimi(x).length)!;
    e.binalar = { ...e.binalar, tasOcagi: 5, demirMadeni: 5, petrolKuyusu: 5, uranyumMadeni: 5, platinMadeni: 5, zumrutMadeni: 5, elmasMadeni: 5, dogalgazKuyusu: 5, nadirElementMadeni: 5 };
    const [k, once] = eyaletUretimi(e, d).find(([x]) => x !== 'Demir')!;
    d.ulkeler.Turkey.teknoloji[`kaynak/${k}`] = 5;
    expect(eyaletUretimi(e, d).find(([x]) => x === k)![1]).toBe(Math.round(once * 1.5));
  });
});
