import { describe, expect, it } from 'vitest';
import { yeniOyun } from './durum';
import { turuBitir } from './tur';
import { bellekDeposu, KAYIT_ANAHTARI, kaydet, kayitOzeti, kayitSil, yukle } from './kayit';

describe('kayıt', () => {
  it('kaydedilen oyun aynen geri yüklenir ve aynı şekilde devam eder', () => {
    const depo = bellekDeposu();
    let d = yeniOyun({ oyuncu: 'Turkey', botSayisi: 10 });
    for (let i = 0; i < 5; i++) d = turuBitir(d);
    kaydet(depo, d, new Date('2026-01-01T00:00:00Z'));
    const y = yukle(depo);
    expect(y && 'durum' in y).toBe(true);
    if (!y || 'hata' in y) return;
    expect(y.durum).toEqual(d);
    expect(y.kayitZamani).toBe('2026-01-01T00:00:00.000Z');
    let a = d, b = y.durum;
    for (let i = 0; i < 5; i++) { a = turuBitir(a); b = turuBitir(b); }
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });

  it('kayıt yoksa null, bozuksa ya da sürümü farklıysa hata', () => {
    const depo = bellekDeposu();
    expect(yukle(depo)).toBeNull();
    depo.yaz(KAYIT_ANAHTARI, '{bozuk');
    expect(yukle(depo)).toEqual({ hata: 'Kayıt dosyası bozuk' });
    depo.yaz(KAYIT_ANAHTARI, JSON.stringify({ surum: 0, durum: {} }));
    expect((yukle(depo) as { hata: string }).hata).toContain('uyumlu değil');
  });

  it('özet ve silme', () => {
    const depo = bellekDeposu();
    kaydet(depo, turuBitir(yeniOyun({ oyuncu: 'Japan', sure: 'Hızlı' })));
    expect(kayitOzeti(depo)).toMatchObject({ oyuncu: 'Japan', tur: 1, sure: 'Hızlı', bitti: false });
    kayitSil(depo);
    expect(kayitOzeti(depo)).toBeNull();
  });

  it('kayıt boyutu makul (localStorage sınırı ~5 MB)', () => {
    const depo = bellekDeposu();
    let d = yeniOyun({ oyuncu: 'Turkey', botSayisi: 10 });
    for (let i = 0; i < 20; i++) d = turuBitir(d);
    kaydet(depo, d);
    expect(depo.oku(KAYIT_ANAHTARI)!.length).toBeLessThan(1_000_000);
  });
});
