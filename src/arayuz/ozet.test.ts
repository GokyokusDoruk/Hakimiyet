import { describe, expect, it } from 'vitest';
import { yeniOyun } from '../oyun/durum';
import { turuBitir } from '../oyun/tur';
import { baskentiOlan, binaListesi, eyaletOrdusu, milyon, sayi, stokSatirlari, ulkeOzeti } from './ozet';

describe('ekran özetleri', () => {
  const d = yeniOyun({ oyuncu: 'Turkey' });

  it('sayılar tam sayı ve Türkçe biçimde', () => {
    expect(sayi(1240.4)).toBe('1.240');
    expect(milyon(64000)).toBe('64');
    expect(milyon(1250)).toBe('1,3');
  });

  it('üst çubuk değerleri başlangıç durumuyla tutarlı', () => {
    const o = ulkeOzeti(d);
    expect(o.altin).toBe(d.ulkeler.Turkey.stok['Altın']);
    expect(o.nufusBin).toBe(64000);
    expect(o.orduBin).toBe(256);
    expect(o.eyaletSayisi).toBe(3);
    expect(o.enerjiliEyalet).toBe(3);
    expect(o.hedefPay).toBe(30);
    expect(o.ortalamaBaglilik).toBe(100);
    expect(Number.isInteger(o.dunyaPayi)).toBe(true);
  });

  it('stoklar değerliden ucuza, altın ayrı', () => {
    const s = stokSatirlari(d).map(([k]) => k);
    expect(s).not.toContain('Altın');
    expect(s[0]).toBe('Petrol');
    expect(s.at(-1)).toBe('Gıda');
  });

  it('başkent, binalar ve ordu', () => {
    const b = d.ulkeler.Turkey.baskent;
    expect(baskentiOlan(d, b)).toBe('Turkey');
    // Tarım, Hayvancılık, Karakol ve başlangıç enerjisi için Rüzgar Türbini
    expect(binaListesi(d.eyaletler[b]).map(x => x.ad)).toEqual(['Hayvancılık Çiftliği', 'Polis Karakolu', 'Rüzgar Türbini', 'Tarım Arazisi']);
    expect(eyaletOrdusu(d, b)).toEqual([{ sahip: 'Turkey', askerBin: 256 }]);
  });

  it('tur bitince rapor dolu gelir', () => {
    const s = turuBitir(d);
    expect(s.rapor.length).toBeGreaterThan(0);
    expect(ulkeOzeti(s).altin).toBe(ulkeOzeti(d).altin + ulkeOzeti(d).altinDegisimi);
  });
});
