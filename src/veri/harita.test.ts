import { describe, expect, it } from 'vitest';
import { DOGAL_KAYNAKLAR, HARITA, eyaletlerOf } from './harita';

const E = HARITA.eyaletler;
const adiyla = (ulke: string, ad: string) => eyaletlerOf(ulke).find(e => e.ad === ad);

describe('harita verisi', () => {
  it('eyalet id’leri sıralı ve dizideki yerleriyle aynı', () => {
    E.forEach((e, i) => expect(e.id).toBe(i));
  });

  it('tasarımdaki eyalet sayılarına uyar (v0.6)', () => {
    const beklenen: Record<string, number> = {
      Turkey: 3, Iran: 3, France: 2, Germany: 3, Egypt: 3, Mexico: 4, Poland: 2, Italy: 3, Spain: 2,
      'United Kingdom': 3, Finland: 2, 'Saudi Arabia': 2, Romania: 2, Portugal: 2, Greece: 2, Greenland: 2,
    };
    for (const [ulke, n] of Object.entries(beklenen)) expect(eyaletlerOf(ulke).length, ulke).toBe(n);
    // Rusya ve Kanada isimli merkez noktalarına göre bölünür; Moskova, Krasnoyarsk, Alberta ve Kuzeybatı Toprakları ikiye ayrıldı
    expect(eyaletlerOf('Russia').length).toBe(21);
    expect(eyaletlerOf('Canada').length).toBe(13);
    for (const ad of ['Smolensk', 'Evenkiya', 'Saskatchewan', 'Mackenzie']) expect(E.some(e => e.ad === ad), ad).toBe(true);
    expect(eyaletlerOf('China').length).toBe(9);
  });

  it('küçük ülkeler komşularıyla birleşmiş', () => {
    for (const k of ['Luxembourg', 'Andorra', 'Vatican', 'Monaco']) expect(HARITA.ulkeler[k], k).toBeUndefined();
  });

  it('her eyalette 1–3 farklı ve geçerli doğal kaynak var', () => {
    for (const e of E) {
      expect(e.kaynaklar.length, e.ad).toBeGreaterThanOrEqual(1);
      expect(e.kaynaklar.length, e.ad).toBeLessThanOrEqual(3);
      expect(new Set(e.kaynaklar).size, e.ad).toBe(e.kaynaklar.length);
      for (const k of e.kaynaklar) expect(DOGAL_KAYNAKLAR, e.ad).toContain(k);
    }
  });

  it('uranyum dünyada var ve Kazakistan’da çıkıyor', () => {
    expect(E.some(e => e.kaynaklar.includes('Uranyum'))).toBe(true);
    expect(eyaletlerOf('Kazakhstan').some(e => e.kaynaklar.includes('Uranyum'))).toBe(true);
  });

  it('eyalet isimleri ülke içinde benzersiz', () => {
    for (const u of Object.keys(HARITA.ulkeler)) {
      const adlar = eyaletlerOf(u).map(e => e.ad);
      expect(new Set(adlar).size, u).toBe(adlar.length);
    }
  });

  it('komşuluk iki yönlü ve kendine komşu olan eyalet yok', () => {
    HARITA.komsu.forEach((liste, a) => {
      expect(liste).not.toContain(a);
      for (const b of liste) expect(HARITA.komsu[b], `${a}-${b}`).toContain(a);
    });
  });

  it('bilinen kara komşulukları doğru', () => {
    const marmara = adiyla('Turkey', 'Marmara ve Ege')!;
    const yunanistan = eyaletlerOf('Greece');
    expect(yunanistan.some(g => HARITA.komsu[marmara.id].includes(g.id))).toBe(true);
    const dogu = adiyla('Turkey', 'Doğu Anadolu')!;
    expect(eyaletlerOf('Georgia').some(g => HARITA.komsu[dogu.id].includes(g.id))).toBe(true);
  });

  it('deniz geçişleri komşu sayılır', () => {
    for (const [a, b] of HARITA.deniz) {
      expect(HARITA.komsu[a]).toContain(b);
      expect(HARITA.komsu[b]).toContain(a);
    }
    const kibris = eyaletlerOf('Cyprus')[0];
    expect(eyaletlerOf('Turkey').some(t => HARITA.komsu[kibris.id].includes(t.id))).toBe(true);
  });

  it('her eyaletin çizilebilir bir yolu ve harita içinde merkezi var', () => {
    for (const e of E) {
      expect(e.yol.startsWith('M'), e.ad).toBe(true);
      expect(e.x).toBeGreaterThanOrEqual(0);
      expect(e.x).toBeLessThanOrEqual(HARITA.genislik);
    }
  });
});
