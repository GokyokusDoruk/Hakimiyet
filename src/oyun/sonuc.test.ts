import { describe, expect, it } from 'vitest';
import { yeniOyun, type OyunDurumu } from './durum';
import { turuBitir } from './tur';
import { hakimiyetPuani, ortalamaBaglilik, puanSiralamasi, zaferDurumu } from './sonuc';

/** Ülkeye ilk n eyaleti verir (başkentleri hariç, ülkeler yıkılmasın) */
function ver(d: OyunDurumu, ulke: string, n: number, baglilik = 100): void {
  const baskentler = new Set(Object.values(d.ulkeler).map(u => u.baskent));
  let k = d.eyaletler.filter(e => e.sahip === ulke).length;
  for (const e of d.eyaletler) {
    if (k >= n) break;
    if (e.sahip === ulke || baskentler.has(e.id)) continue;
    e.sahip = ulke; e.baglilik = baglilik; k++;
  }
}

describe('oyunun sonu', () => {
  it('Hâkimiyet Puanı = (eyalet ÷ başlangıç eyaleti) × ortalama bağlılık + 10 × teknoloji + 10 × refah', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    // Başlangıçta herkes 1 × bağlılık: büyük ülkeler önde başlamaz
    expect(hakimiyetPuani(d, 'Turkey')).toBe(100);
    expect(hakimiyetPuani(d, 'China')).toBe(100);
    d.ulkeler.Turkey.teknoloji = { askeri: 2, 'refah/Bilgisayar': 1 };
    expect(hakimiyetPuani(d, 'Turkey')).toBe(100 + 30 + 10);
    // 3 eyaletten 6'ya çıkmak puanı ikiye katlar
    ver(d, 'Turkey', 6);
    expect(hakimiyetPuani(d, 'Turkey')).toBe(200 + 40);
    d.eyaletler.find(e => e.sahip === 'Turkey' && e.id !== d.ulkeler.Turkey.baskent)!.baglilik = 40;
    expect(ortalamaBaglilik(d, 'Turkey')).toBe(90); // 6 eyaletten biri %40
  });

  it('kazanma: eyalet payı ve bağlılık birlikte gerekir', () => {
    let d = yeniOyun({ oyuncu: 'Turkey', sure: 'Hızlı' });
    ver(d, 'Turkey', Math.round(d.eyaletler.length * 0.3), 20);
    expect(zaferDurumu(d, 'Turkey').saglandi).toBe(false);
    d = turuBitir(d);
    expect(d.sonuc).toBeNull();
    for (const e of d.eyaletler) if (e.sahip === 'Turkey') e.baglilik = 60;
    d = turuBitir(d);
    expect(d.sonuc).toMatchObject({ kazanan: 'Turkey', neden: 'fetih' });
  });

  it('bir bot şartı sağlarsa oyuncu kaybeder', () => {
    let d = yeniOyun({ oyuncu: 'Turkey', sure: 'Hızlı', botSayisi: 10 });
    ver(d, 'China', Math.round(d.eyaletler.length * 0.3) + 2);
    d = turuBitir(d);
    expect(d.sonuc).toMatchObject({ kazanan: 'China', neden: 'fetih' });
  });

  it('süre dolunca en yüksek puan kazanır; sıralama sonuçta', () => {
    let d = yeniOyun({ oyuncu: 'Turkey', sure: 'Hızlı', botSayisi: 10 });
    d.tur = 99;
    d = turuBitir(d);
    expect(d.sonuc?.neden).toBe('puan');
    expect(d.sonuc?.kazanan).toBe(puanSiralamasi(d)[0].ulke);
    expect(d.sonuc?.siralama.length).toBe(5);
  });

  it('kazanmaya yaklaşan ülke bir kez ilan edilir', () => {
    let d = yeniOyun({ oyuncu: 'Turkey', sure: 'Hızlı', botSayisi: 10 });
    ver(d, 'China', Math.round(d.eyaletler.length * 0.3 * 0.85));
    d = turuBitir(d);
    expect(d.rapor.some(r => r.metin.includes('dünya hâkimiyetine yaklaşıyor'))).toBe(true);
    d = turuBitir(d);
    expect(d.rapor.some(r => r.metin.includes('dünya hâkimiyetine yaklaşıyor'))).toBe(false);
  });
});
