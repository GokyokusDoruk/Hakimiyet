import { describe, expect, it } from 'vitest';
import { HARITA } from '../veri/harita';
import { yeniOyun, type OyunDurumu } from './durum';
import { turuBitir } from './tur';
import { SavasGerekli, yuruyusEmri } from './ordu';
import { bahaneKalan, bahaneUret, savasAc, savasta, savunmaGucu, saldiriGucu } from './savas';

const eyalet = (ad: string) => HARITA.eyaletler.find(e => e.ad === ad)!.id;
const ordu = (d: OyunDurumu, u: string) => d.ordular.find(o => o.sahip === u)!;
const MARMARA = eyalet('Marmara ve Ege'), SELANIK = eyalet('Selanik ve Makedonya'), ATINA = eyalet('Atina ve Mora');

/** Türk ordusu Marmara'da, askere alma kapalı (sayılar sabit kalsın) */
function hazirla(): OyunDurumu {
  const d = yeniOyun({ oyuncu: 'Turkey' });
  for (const e of d.eyaletler) e.askereAlma = 0;
  ordu(d, 'Turkey').eyalet = MARMARA;
  return d;
}

describe('savaş açma', () => {
  it('bahane 5 tur sürer; hazır olmadan ilan edilemez; az mutluluk götürür', () => {
    let d = hazirla();
    const mutluluk = d.eyaletler[MARMARA].mutluluk;
    bahaneUret(d, 'Turkey', 'Greece');
    expect(bahaneKalan(d, 'Turkey', 'Greece')).toBe(5);
    expect(d.eyaletler[MARMARA].mutluluk).toBe(mutluluk - 5);
    expect(() => savasAc(d, 'Turkey', 'Greece', false)).toThrow('hazır değil');
    expect(() => bahaneUret(d, 'Turkey', 'Greece')).toThrow();
    for (let i = 0; i < 5; i++) d = turuBitir(d);
    expect(bahaneKalan(d, 'Turkey', 'Greece')).toBe(0);
    savasAc(d, 'Turkey', 'Greece', false);
    expect(savasta(d, 'Turkey', 'Greece') && savasta(d, 'Greece', 'Turkey')).toBe(true);
    expect(bahaneKalan(d, 'Turkey', 'Greece')).toBeNull();
  });

  it('sürpriz savaş hemen başlar, çok mutluluk götürür', () => {
    const d = hazirla();
    const mutluluk = d.eyaletler[MARMARA].mutluluk;
    savasAc(d, 'Turkey', 'Greece', true);
    expect(savasta(d, 'Turkey', 'Greece')).toBe(true);
    expect(d.eyaletler[MARMARA].mutluluk).toBe(mutluluk - 15);
    expect(() => savasAc(d, 'Turkey', 'Greece', true)).toThrow('zaten');
  });

  it('savaş yokken yabancı eyalete yürüme emri savaş ister', () => {
    const d = hazirla();
    try {
      yuruyusEmri(d, 'Turkey', ordu(d, 'Turkey').id, SELANIK);
      expect.unreachable();
    } catch (h) {
      expect(h).toBeInstanceOf(SavasGerekli);
      expect((h as SavasGerekli).ulke).toBe('Greece');
    }
  });
});

describe('çarpışma ve fetih', () => {
  it('savunmasız eyalet alınır, bağlılık %10 başlar', () => {
    let d = hazirla();
    savasAc(d, 'Turkey', 'Greece', true);
    yuruyusEmri(d, 'Turkey', ordu(d, 'Turkey').id, SELANIK);
    d = turuBitir(d);
    expect(d.eyaletler[SELANIK].sahip).toBe('Turkey');
    // %10'dan başlar; aynı turun sonunda asimilasyon biraz artırır
    expect(d.eyaletler[SELANIK].baglilik).toBeGreaterThanOrEqual(10);
    expect(d.eyaletler[SELANIK].baglilik).toBeLessThanOrEqual(15);
    expect(ordu(d, 'Turkey').eyalet).toBe(SELANIK);
    expect(d.rapor.some(r => r.tip === 'savas' && r.metin.includes('ele geçirildi'))).toBe(true);
  });

  it('başkent alınınca savunan ordu yok olur, stoklar geçer, ülke yıkılır', () => {
    let d = hazirla();
    const yunanStok = { ...d.ulkeler.Greece.stok };
    const altin = d.ulkeler.Turkey.stok['Altın']!;
    savasAc(d, 'Turkey', 'Greece', true);
    yuruyusEmri(d, 'Turkey', ordu(d, 'Turkey').id, ATINA);
    const raporlar: string[] = [];
    // Atina'ya 1 ya da 2 adımda varılır (adalar yüzünden Marmara'ya komşu olabilir)
    for (let i = 0; i < 2 && d.eyaletler[ATINA].sahip !== 'Turkey'; i++) { d = turuBitir(d); raporlar.push(...d.rapor.map(r => r.metin)); }
    expect(d.eyaletler[ATINA].sahip).toBe('Turkey');
    expect(d.ordular.some(o => o.sahip === 'Greece')).toBe(false);
    expect(d.ulkeler.Greece.hayatta).toBe(false);
    expect(d.ulkeler.Turkey.stok['Altın']!).toBeGreaterThan(altin + yunanStok['Altın']!);
    expect(d.ulkeler.Greece.stok).toEqual({});
    expect(ordu(d, 'Turkey').askerBin).toBeLessThan(256); // kazanan da kayıp verir
    expect(ordu(d, 'Turkey').askerBin).toBeGreaterThan(200);
    expect(raporlar.some(m => m.startsWith('Çarpışma'))).toBe(true);
    expect(raporlar.some(m => m.includes('Stokları sana geçti'))).toBe(true);
    expect(savasta(d, 'Turkey', 'Greece')).toBe(false);
  });

  it('zayıf saldıran yok olur, eyalet alınamaz', () => {
    let d = hazirla();
    savasAc(d, 'Turkey', 'Greece', true);
    const o = ordu(d, 'Turkey');
    o.askerBin = 10;
    o.eyalet = SELANIK;
    d.eyaletler[SELANIK].sahip = 'Turkey';
    yuruyusEmri(d, 'Turkey', o.id, ATINA);
    d = turuBitir(d);
    expect(d.ordular.some(x => x.sahip === 'Turkey')).toBe(false);
    expect(d.eyaletler[ATINA].sahip).toBe('Greece');
    expect(ordu(d, 'Greece').askerBin).toBeLessThan(44);
  });

  it('kale savunmayı 2 katına çıkarır; petrolsüz güç yarıya iner', () => {
    const d = hazirla();
    const g = ordu(d, 'Greece');
    const once = savunmaGucu(d, g);
    d.eyaletler[g.eyalet].binalar.kale = 1;
    expect(savunmaGucu(d, g)).toBeCloseTo(once * 2);
    const t = ordu(d, 'Turkey');
    const tam = saldiriGucu(d, t);
    d.ulkeler.Turkey.petrolOrani = 0;
    expect(saldiriGucu(d, t)).toBeCloseTo(tam / 2);
  });

  it('oyuncunun başkenti düşerse oyun biter', () => {
    let d = hazirla();
    savasAc(d, 'Greece', 'Turkey', true);
    d.ordular = d.ordular.filter(o => o.sahip !== 'Turkey');
    const g = ordu(d, 'Greece');
    g.eyalet = MARMARA;
    d.eyaletler[MARMARA].sahip = 'Greece';
    g.rota = [d.ulkeler.Turkey.baskent];
    g.ilerleme = 0;
    d = turuBitir(d);
    expect(d.sonuc?.neden).toBe('baskentDustu');
  });
});
