import { describe, expect, it } from 'vitest';
import { Rastgele, tohumOf } from './rastgele';

describe('Rastgele', () => {
  it('aynı tohum aynı diziyi verir', () => {
    const a = new Rastgele(42), b = new Rastgele(42);
    for (let i = 0; i < 100; i++) expect(a.sonraki()).toBe(b.sonraki());
  });

  it('durumdan devam etmek aynı diziyi sürdürür (kayıt/yükleme)', () => {
    const a = new Rastgele(7);
    a.sonraki(); a.sonraki();
    const b = new Rastgele(a.durum);
    expect(b.sonraki()).toBe(a.sonraki());
  });

  it('tamSayi iki ucu da kapsar ve dışına çıkmaz', () => {
    const r = new Rastgele(1);
    const gorulen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const n = r.tamSayi(1, 6);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(6);
      gorulen.add(n);
    }
    expect(gorulen.size).toBe(6);
  });

  it('dağılım kabaca düzgün', () => {
    const r = new Rastgele(99);
    let toplam = 0;
    for (let i = 0; i < 10000; i++) toplam += r.sonraki();
    expect(toplam / 10000).toBeGreaterThan(0.48);
    expect(toplam / 10000).toBeLessThan(0.52);
  });

  it('boş diziden seçim hata verir; tohum metinden kararlı türetilir', () => {
    expect(() => new Rastgele(1).sec([])).toThrow();
    expect(tohumOf('Turkey')).toBe(tohumOf('Turkey'));
    expect(tohumOf('Turkey')).not.toBe(tohumOf('Greece'));
  });
});
