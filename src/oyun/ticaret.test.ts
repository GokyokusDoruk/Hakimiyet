import { describe, expect, it } from 'vitest';
import { yeniOyun, type OyunDurumu } from './durum';
import { turuBitir } from './tur';
import { ekonomiDokumu } from './ekonomi';
import { savasAc } from './savas';
import {
  anlasmaIptal, komsuUlkeler, takasOrani, teklifGonder, teklifKontrol, teklifMiktari, talepArz,
} from './ticaret';

const oyun = () => { const d = yeniOyun({ oyuncu: 'Turkey' }); for (const e of d.eyaletler) e.askereAlma = 0; return d; };
const stok = (d: OyunDurumu, u: string, k: string) => d.ulkeler[u].stok[k as 'Gıda'] ?? 0;

describe('ticaret', () => {
  it('sabit oran: 10 Gıda = 3 Petrol, 4 Demir = 1 Platin, 1 Petrol = 10 Altın', () => {
    expect(takasOrani('Gıda', 'Petrol')).toEqual({ ver: 10, al: 3 });
    expect(takasOrani('Demir', 'Platin')).toEqual({ ver: 3, al: 1 });
    expect(takasOrani('Petrol', 'Altın')).toEqual({ ver: 1, al: 10 });
    expect(teklifMiktari({ ver: 'Gıda', al: 'Petrol', kat: 2 })).toEqual({ ver: 20, al: 6 });
  });

  it('komşular kara ve deniz geçişinden; uzak ülke komşu değil', () => {
    const d = oyun();
    const k = komsuUlkeler(d, 'Turkey');
    expect(k).toContain('Greece');
    expect(k).toContain('Cyprus'); // deniz geçişi
    expect(k).not.toContain('France');
  });

  it('talep ve arz stoğa göre', () => {
    const d = oyun();
    d.ulkeler.Greece.stok['Petrol'] = 100;
    d.ulkeler.Greece.stok['Demir'] = 0;
    const t = talepArz(d, 'Greece');
    expect(t.arz).toContain('Petrol');
    expect(t.talep).toContain('Demir');
  });

  it('tek seferlik: hemen takas, Türkiye özelliğiyle +%15 fazla alır', () => {
    const d = oyun();
    d.ulkeler.Greece.stok['Petrol'] = 100;
    const gida = stok(d, 'Turkey', 'Gıda'), petrol = stok(d, 'Turkey', 'Petrol');
    expect(teklifGonder(d, 'Turkey', { ortak: 'Greece', ver: 'Gıda', al: 'Petrol', kat: 2, duzenli: false })).toBeNull();
    expect(stok(d, 'Turkey', 'Gıda')).toBe(gida - 20);
    expect(stok(d, 'Turkey', 'Petrol')).toBe(petrol + Math.round(6 * 1.15));
    expect(stok(d, 'Greece', 'Petrol')).toBe(94);
  });

  it('reddedilen teklifler: stok yok, ortak veremez, komşu değil, savaş', () => {
    const d = oyun();
    expect(teklifKontrol(d, 'Turkey', { ortak: 'Greece', ver: 'Elmas', al: 'Gıda', kat: 1, duzenli: false })).toContain('Elinde');
    expect(teklifKontrol(d, 'Turkey', { ortak: 'Greece', ver: 'Gıda', al: 'Elmas', kat: 1, duzenli: false })).toContain('veremez');
    expect(teklifKontrol(d, 'Turkey', { ortak: 'France', ver: 'Gıda', al: 'Petrol', kat: 1, duzenli: false })).toContain('komşu');
    savasAc(d, 'Turkey', 'Greece', true);
    expect(teklifKontrol(d, 'Turkey', { ortak: 'Greece', ver: 'Gıda', al: 'Petrol', kat: 1, duzenli: false })).toContain('Savaş');
  });

  it('düzenli anlaşma her tur yapılır, altın dökümde görünür, savaşta biter', () => {
    let d = oyun();
    d.ulkeler.Greece.stok['Altın'] = 5000;
    const a = teklifGonder(d, 'Turkey', { ortak: 'Greece', ver: 'İnşaat Malzemeleri', al: 'Altın', kat: 1, duzenli: true })!;
    expect(a.aMiktar).toBe(1);
    expect(a.bMiktar).toBe(6);
    expect(ekonomiDokumu(d, 'Turkey').gelirler.some(g => g.ad.startsWith('Ticaret: Yunanistan'))).toBe(true);
    const altin = stok(d, 'Turkey', 'Altın');
    const net = ekonomiDokumu(d, 'Turkey').net;
    d = turuBitir(d);
    expect(stok(d, 'Turkey', 'Altın')).toBe(altin + net);
    expect(d.anlasmalar).toHaveLength(1);
    savasAc(d, 'Turkey', 'Greece', true);
    expect(d.anlasmalar).toHaveLength(0);
  });

  it('iptal', () => {
    const d = oyun();
    d.ulkeler.Greece.stok['Petrol'] = 100;
    const a = teklifGonder(d, 'Turkey', { ortak: 'Greece', ver: 'Gıda', al: 'Petrol', kat: 1, duzenli: true })!;
    anlasmaIptal(d, 'Turkey', a.id);
    expect(d.anlasmalar).toHaveLength(0);
    expect(() => anlasmaIptal(d, 'Turkey', a.id)).toThrow();
  });
});
