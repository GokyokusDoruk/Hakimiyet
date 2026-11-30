import { describe, expect, it } from 'vitest';
import { yeniOyun } from './durum';
import { turuBitir } from './tur';
import { ekonomiDokumu } from './ekonomi';
import { askerHedefi } from './ordu';
import { mutlulukHedefi } from './toplum';
import { yonetimDegistir, yonetimEtkileri, yonetimKilidi } from './yonetim';

describe('yönetim şekli', () => {
  it('Nötr başlar; değiştirince 10 tur kilitlenir', () => {
    let d = yeniOyun({ oyuncu: 'Turkey' });
    expect(d.ulkeler.Turkey.yonetim).toBe('Nötr');
    expect(yonetimKilidi(d, 'Turkey')).toBe(0);
    yonetimDegistir(d, 'Turkey', 'Otoriter');
    expect(yonetimKilidi(d, 'Turkey')).toBe(10);
    expect(() => yonetimDegistir(d, 'Turkey', 'Demokrasi')).toThrow('10 tur');
    expect(() => yonetimDegistir(d, 'Turkey', 'Otoriter')).toThrow('Zaten');
    for (let i = 0; i < 10; i++) d = turuBitir(d);
    expect(yonetimKilidi(d, 'Turkey')).toBe(0);
    yonetimDegistir(d, 'Turkey', 'Demokrasi');
    expect(d.ulkeler.Turkey.yonetim).toBe('Demokrasi');
  });

  it('vergi, askere alma ve mutluluk yönetime göre değişir', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const e = d.eyaletler[d.ulkeler.Turkey.baskent];
    const vergi = ekonomiDokumu(d, 'Turkey').gelir, asker = askerHedefi(d, e), mutluluk = mutlulukHedefi(d, e).hedef;
    yonetimDegistir(d, 'Turkey', 'Demokrasi');
    expect(ekonomiDokumu(d, 'Turkey').gelir).toBeLessThan(vergi * 0.72);
    expect(askerHedefi(d, e)).toBe(Math.round(asker * 0.2));
    expect(mutlulukHedefi(d, e).hedef).toBe(mutluluk + 15);
  });

  it('etkiler yazıyla', () => {
    expect(yonetimEtkileri('Nötr')).toEqual([]);
    expect(yonetimEtkileri('Demokrasi')).toEqual(['Vergi -%30', 'Askere alma ×0,2', 'Mutluluk +15', '+1 araştırma yuvası']);
    expect(yonetimEtkileri('Otoriter')).toEqual(['Vergi +%30', 'Askere alma ×2', 'Mutluluk -15']);
  });
});
