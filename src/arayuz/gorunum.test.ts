import { describe, expect, it } from 'vitest';
import { HARITA } from '../veri/harita';
import { yeniOyun } from '../oyun/durum';
import { EN_DAR_GENISLIK, haritaNoktasi, kaydir, sigdir, sinirla, yakinlas, yolKutusu } from './gorunum';
import { eyaletRengi, HARITA_MODLARI, lejant, OYUNCU_RENGI, enDegerliKaynak, ULKE_KOMSULARI, ULKE_TONU, ulkeRengi, yuzdeRengi } from './modlar';

const harita = { w: HARITA.genislik, h: HARITA.yukseklik };
const ekran = { w: 800, h: 600 };
const yakin = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-6);

describe('görünüm', () => {
  it('görünüm ekran oranını korur ve harita dışına kaçmaz', () => {
    const v = sinirla({ x: -5000, y: -5000, w: 300, h: 10 }, harita, ekran);
    yakin(v.h / v.w, 600 / 800);
    expect(v.x + v.w / 2).toBeGreaterThanOrEqual(0);
    expect(v.y + v.h / 2).toBeGreaterThanOrEqual(0);
  });

  it('yakınlaştırma sınırları', () => {
    expect(sinirla({ x: 0, y: 0, w: 1, h: 1 }, harita, ekran).w).toBe(EN_DAR_GENISLIK);
    expect(sinirla({ x: 0, y: 0, w: 1e6, h: 1e6 }, harita, ekran).w).toBeLessThanOrEqual(Math.max(harita.w, harita.h * 800 / 600));
  });

  it('yakınlaştırırken parmağın altındaki nokta yerinde kalır', () => {
    const v = sinirla({ x: 900, y: 300, w: 400, h: 300 }, harita, ekran);
    const once = haritaNoktasi(200, 150, v, ekran);
    const sonra = haritaNoktasi(200, 150, yakinlas(v, 200, 150, 2, harita, ekran), ekran);
    yakin(once[0], sonra[0]);
    yakin(once[1], sonra[1]);
    expect(yakinlas(v, 200, 150, 2, harita, ekran).w).toBeCloseTo(200);
  });

  it('kaydırma: parmak 100 piksel sağa giderse görünüm sola kayar', () => {
    const v = sinirla({ x: 900, y: 300, w: 400, h: 300 }, harita, ekran);
    expect(kaydir(v, 100, 0, harita, ekran).x).toBeCloseTo(v.x - 50);
  });

  it('sığdırma kutuyu tamamen içine alır', () => {
    const k = yolKutusu(HARITA.eyaletler.find(e => e.ulke === 'Turkey')!.yol);
    const v = sigdir(k, harita, ekran);
    expect(v.x).toBeLessThanOrEqual(k.x);
    expect(v.y).toBeLessThanOrEqual(k.y);
    expect(v.x + v.w).toBeGreaterThanOrEqual(k.x + k.w);
    expect(v.y + v.h).toBeGreaterThanOrEqual(k.y + k.h);
  });

  it('eyalet kutusu merkezini içerir', () => {
    for (const e of HARITA.eyaletler.slice(0, 40)) {
      const k = yolKutusu(e.yol);
      expect(e.x).toBeGreaterThanOrEqual(k.x - 1);
      expect(e.x).toBeLessThanOrEqual(k.x + k.w + 1);
    }
  });
});

describe('harita modları', () => {
  const d = yeniOyun({ oyuncu: 'Turkey' });

  it('her mod her eyalete bir renk verir ve lejantı var', () => {
    for (const m of HARITA_MODLARI) {
      for (let i = 0; i < d.eyaletler.length; i++) expect(eyaletRengi(m, d, i)).toBeTruthy();
      expect(lejant(m).length).toBeGreaterThan(0);
    }
  });

  it('siyasi: oyuncu kırmızı, komşu ülkeler farklı renkte', () => {
    expect(eyaletRengi('siyasi', d, d.ulkeler.Turkey.baskent)).toBe(OYUNCU_RENGI);
    for (const [u, komsular] of ULKE_KOMSULARI) for (const k of komsular) expect(ULKE_TONU[u], `${u}-${k}`).not.toBe(ULKE_TONU[k]);
    // Oynanamayan ülke soluk çizilir
    expect(ulkeRengi('Greenland')).not.toBe(ulkeRengi('Canada'));
  });

  it('en değerli kaynak ve yüzde rengi', () => {
    expect(enDegerliKaynak(['Demir', 'Elmas', 'Petrol'])).toBe('Elmas');
    expect(enDegerliKaynak([])).toBeNull();
    expect(yuzdeRengi(0)).toBe('hsl(0,55%,40%)');
    expect(yuzdeRengi(100)).toBe('hsl(120,55%,40%)');
  });
});
