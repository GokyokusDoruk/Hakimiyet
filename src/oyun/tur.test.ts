import { describe, expect, it } from 'vitest';
import { HARITA } from '../veri/harita';
import { turTarihi, yeniOyun, type OyunDurumu } from './durum';
import { ASAMALAR, turuBitir, type Asama } from './tur';

const tumSayilarTam = (d: OyunDurumu) => {
  for (const e of d.eyaletler) expect(Number.isInteger(e.nufusBin)).toBe(true);
  for (const o of d.ordular) expect(Number.isInteger(o.askerBin)).toBe(true);
  for (const u of Object.values(d.ulkeler)) for (const v of Object.values(u.stok)) expect(Number.isInteger(v)).toBe(true);
};

describe('yeni oyun', () => {
  const d = yeniOyun({ oyuncu: 'Turkey' });

  it('Ocak 2000, tur 0, oyuncu Türkiye', () => {
    expect(d.tur).toBe(0);
    expect(turTarihi(d.tur).metin).toBe('Ocak 2000');
    expect(d.ulkeler.Turkey.rol).toBe('oyuncu');
    expect(Object.values(d.ulkeler).filter(u => u.rol === 'oyuncu')).toHaveLength(1);
  });

  it('her eyaletin bir sahibi var, başkentler sahibinde', () => {
    expect(d.eyaletler).toHaveLength(HARITA.eyaletler.length);
    for (const e of d.eyaletler) expect(e.sahip).toBe(HARITA.eyaletler[e.id].ulke);
    for (const u of Object.values(d.ulkeler)) expect(d.eyaletler[u.baskent].sahip).toBe(u.anahtar);
  });

  it('oynanabilir ülkelerin ordusu başkentinde', () => {
    const ordu = d.ordular.find(o => o.sahip === 'Turkey')!;
    expect(ordu.eyalet).toBe(d.ulkeler.Turkey.baskent);
    expect(ordu.askerBin).toBe(256);
  });

  it('bütün sayılar tam sayı', () => tumSayilarTam(d));

  it('JSON\'a çevrilip geri okunduğunda aynı (kayıt için)', () => {
    expect(JSON.parse(JSON.stringify(d))).toEqual(d);
  });

  it('oynanabilir olmayan ülke seçilemez', () => {
    expect(() => yeniOyun({ oyuncu: 'Greenland' })).toThrow();
  });
});

describe('tur motoru', () => {
  it('aşamalar tasarımdaki sırada', () => {
    // Emirler (TASARIM 12, adım 2): botlar turun başında emir verir, sonra çözüm sırası
    expect(ASAMALAR.map(a => a.ad)).toEqual([
      'Bot emirleri',
      'Ticaret teslimatları', 'Ordu hareketleri ve savaşlar', 'Toprak değişimleri ve komşuluklar', 'Üretim ve tüketim',
      'Ordu artışı', 'Refah, mutluluk, güvenlik, bağlılık', 'İsyan kontrolü ve yayılması', 'Ajan görevleri',
      'Bina sıraları ve araştırma', 'Kazanma ve kaybetme kontrolü',
    ]);
  });

  it('giren durumu değiştirmez, tarihi bir ay ilerletir', () => {
    const d0 = yeniOyun({ oyuncu: 'Turkey' });
    const kopya = structuredClone(d0);
    const d1 = turuBitir(d0);
    expect(d0).toEqual(kopya);
    expect(d1.tur).toBe(1);
    expect(turTarihi(d1.tur).metin).toBe('Şubat 2000');
    expect(d1.rapor.length).toBeGreaterThan(0);
  });

  it('12 tur sonra Ocak 2001', () => {
    let d = yeniOyun({ oyuncu: 'Turkey' });
    for (let i = 0; i < 12; i++) d = turuBitir(d);
    expect(turTarihi(d.tur).metin).toBe('Ocak 2001');
    tumSayilarTam(d);
  });

  it('aynı tohum ve aynı emirler aynı sonucu verir', () => {
    const zarAt: Asama = { ad: 'zar', gorev: 'test', calistir: ({ d, r }) => { d.eyaletler[0].nufusBin += r.tamSayi(1, 100); } };
    const oyna = () => { let d = yeniOyun({ oyuncu: 'Turkey', tohum: 5 }); for (let i = 0; i < 20; i++) d = turuBitir(d, [zarAt]); return d; };
    expect(oyna()).toEqual(oyna());
  });

  it('süre dolunca oyun biter ve bitmiş oyunda tur ilerlemez', () => {
    let d = yeniOyun({ oyuncu: 'Turkey', sure: 'Hızlı' });
    while (!d.sonuc) d = turuBitir(d);
    expect(d.tur).toBe(100);
    // Botsuz oyunda tek yarışan oyuncu: süre dolunca puanla kazanır
    expect(d.sonuc).toMatchObject({ tur: 100, kazanan: 'Turkey', neden: 'puan' });
    expect(() => turuBitir(d)).toThrow();
  });

  it('başkent düşerse oyuncu kaybeder', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    d.eyaletler[d.ulkeler.Turkey.baskent].sahip = 'Greece';
    const d1 = turuBitir(d);
    expect(d1.sonuc?.neden).toBe('baskentDustu');
    expect(d1.ulkeler.Turkey.hayatta).toBe(false);
  });

  it('dünyanın yarısını alan oyuncu kazanır (Normal)', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const hedef = Math.ceil(d.eyaletler.length / 2);
    let sahip = d.eyaletler.filter(e => e.sahip === 'Turkey').length;
    for (const e of d.eyaletler) {
      if (sahip >= hedef) break;
      if (e.sahip !== 'Turkey') { e.sahip = 'Turkey'; sahip++; }
    }
    const d1 = turuBitir(d);
    expect(d1.sonuc?.kazanan).toBe('Turkey');
  });
});
