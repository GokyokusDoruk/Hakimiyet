import { describe, expect, it } from 'vitest';
import { yeniOyun } from './durum';
import { turuBitir } from './tur';
import { altinAcigiKapat, binaBakimi, ekonomiDokumu, eyaletVergisi, orduBakimi, vergiAyarla } from './ekonomi';

describe('ekonomi', () => {
  const d = yeniOyun({ oyuncu: 'Turkey' });
  const baskent = d.eyaletler[d.ulkeler.Turkey.baskent];

  it('vergi = nüfus (milyon) × kişi başı × yönetim × bağlılık', () => {
    // Orta vergi: milyon başına 10 altın
    expect(eyaletVergisi(d, baskent)).toBe(Math.round(baskent.nufusBin / 1000 * 10));
    const e = structuredClone(baskent);
    e.baglilik = 50;
    expect(eyaletVergisi(d, e)).toBe(Math.round(baskent.nufusBin / 1000 * 10 * 0.5));
    e.vergi = 0;
    expect(eyaletVergisi(d, e)).toBe(0);
  });

  it('Otoriter yönetim ve ülke özelliği vergiyi artırır', () => {
    const o = yeniOyun({ oyuncu: 'Ireland' });
    const e = o.eyaletler[o.ulkeler.Ireland.baskent];
    const nötr = eyaletVergisi(o, e);
    expect(nötr).toBe(Math.round(e.nufusBin / 1000 * 10 * 1.15));
    o.ulkeler.Ireland.yonetim = 'Otoriter';
    expect(eyaletVergisi(o, e)).toBe(Math.round(e.nufusBin / 1000 * 10 * 1.15 * 1.3));
  });

  it('bakımlar: bina seviye başına 2, ordu bin asker başına 1, Moğolistan -%20', () => {
    // Tarım 1, Hayvancılık 1, Rüzgar 2 (başlangıç enerjisi) ve Karakol 1
    expect(binaBakimi(baskent)).toEqual({ karakol: 2, diger: 2 + 2 + 4 });
    expect(orduBakimi(d, 'Turkey')).toEqual({ askerBin: 256, altin: 256 });
    const m = yeniOyun({ oyuncu: 'Mongolia' });
    const ordu = orduBakimi(m, 'Mongolia');
    expect(ordu.altin).toBe(Math.round(ordu.askerBin * 0.8));
  });

  it('döküm toplamları tutarlı ve tam sayı', () => {
    const k = ekonomiDokumu(d, 'Turkey');
    expect(k.gelirler.length).toBe(3);
    expect(k.gelir).toBe(640);
    // ordu 256 + 3 eyalette tarım/hayvancılık/karakol 18 + rüzgar türbinleri (2+1+1 seviye) 8
    expect(k.gider).toBe(256 + 18 + 8);
    expect(k.net).toBe(k.gelir - k.gider);
    for (const s of [...k.gelirler, ...k.giderler]) expect(Number.isInteger(s.miktar)).toBe(true);
  });

  it('tur bitince altın net kadar değişir ve raporlanır', () => {
    const s = turuBitir(d);
    expect(s.ulkeler.Turkey.stok['Altın']).toBe(d.ulkeler.Turkey.stok['Altın']! + ekonomiDokumu(d, 'Turkey').net);
    expect(s.rapor.some(r => r.tip === 'ekonomi')).toBe(true);
  });

  it('altın açığında en değerli yığından başlayarak kaynak yok olur', () => {
    // Petrol 20×10=200, İnşaat 100×6=600 → önce inşaat malzemesi
    const stok = { 'Altın': -50, 'İnşaat Malzemeleri': 100, 'Petrol': 20 };
    expect(altinAcigiKapat(stok)).toEqual([['İnşaat Malzemeleri', 9]]);
    expect(stok).toEqual({ 'Altın': 0, 'İnşaat Malzemeleri': 91, 'Petrol': 20 });
  });

  it('kaynak yetmezse hepsi gider, altın 0 kalır', () => {
    const stok = { 'Altın': -1000, 'Gıda': 10 };
    expect(altinAcigiKapat(stok)).toEqual([['Gıda', 10]]);
    expect(stok).toEqual({ 'Altın': 0, 'Gıda': 0 });
    expect(altinAcigiKapat({ 'Altın': 5 })).toEqual([]);
  });

  it('altın biterse oyuncuya uyarı gider', () => {
    const s = structuredClone(d);
    s.ulkeler.Turkey.stok['Altın'] = -1000;
    const t = turuBitir(s);
    expect(t.ulkeler.Turkey.stok['Altın']).toBe(0);
    expect(t.rapor.some(r => r.tip === 'uyari')).toBe(true);
  });

  it('vergi ayarı sadece kendi eyaletinde ve geçerli seviyede', () => {
    const s = structuredClone(d);
    vergiAyarla(s, 'Turkey', baskent.id, 4);
    expect(s.eyaletler[baskent.id].vergi).toBe(4);
    expect(() => vergiAyarla(s, 'Turkey', baskent.id, 5)).toThrow();
    expect(() => vergiAyarla(s, 'Turkey', s.ulkeler.Greece.baskent, 1)).toThrow();
  });
});
