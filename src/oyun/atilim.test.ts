import { describe, expect, it } from 'vitest';
import { yeniOyun } from './durum';
import { turuBitir } from './tur';
import { atilimYap } from './atilim';
import { insaatEkle, insaatSecenekleri } from './insaat';
import { orduPetrolu } from './ordu';
import { saldiriGucu, savunmaGucu } from './savas';

describe('nadir element işleme ve atılımlar', () => {
  it('işleme tesisi her eyalete kurulabilir ve nadir elementi işler', () => {
    let d = yeniOyun({ oyuncu: 'Turkey' });
    const id = d.ulkeler.Turkey.baskent;
    expect(insaatSecenekleri(d, 'Turkey', id).some(s => s.bina.id === 'nadirIsleme')).toBe(true);
    expect(insaatSecenekleri(d, 'Turkey', id).find(s => s.bina.id === 'atomTesisi')!.engel).toContain('Uranyum 5');
    insaatEkle(d, 'Turkey', id, 'nadirIsleme');
    for (let i = 0; i < 5; i++) d = turuBitir(d);
    expect(d.eyaletler[id].binalar.nadirIsleme).toBe(1);
    d.ulkeler.Turkey.stok['Nadir Element'] = 3;
    d = turuBitir(d);
    expect(d.ulkeler.Turkey.stok['İşlenmiş Nadir Element']).toBe(1);
  });

  it('atılım 10 işlenmiş nadir element ister ve bir kez yapılır', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    expect(() => atilimYap(d, 'Turkey', 'drone')).toThrow('10 işlenmiş');
    d.ulkeler.Turkey.stok['İşlenmiş Nadir Element'] = 25;
    const o = d.ordular.find(x => x.sahip === 'Turkey')!;
    const saldiri = saldiriGucu(d, o), savunma = savunmaGucu(d, o);
    atilimYap(d, 'Turkey', 'drone');
    expect(saldiriGucu(d, o)).toBeCloseTo(saldiri * 1.5);
    expect(() => atilimYap(d, 'Turkey', 'drone')).toThrow('zaten');
    atilimYap(d, 'Turkey', 'tank');
    expect(savunmaGucu(d, o)).toBeCloseTo(savunma * 1.5);
    expect(d.ulkeler.Turkey.stok['İşlenmiş Nadir Element']).toBe(5);
    expect(() => atilimYap(d, 'Turkey', 'motor')).toThrow();
  });

  it('Verimli Motor yürüyüş petrolünü yarıya indirir', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const o = d.ordular.find(x => x.sahip === 'Turkey')!;
    o.rota = [0];
    const once = orduPetrolu(o, d);
    d.ulkeler.Turkey.atilimlar.push('motor');
    expect(orduPetrolu(o, d)).toBe(Math.ceil(once / 2));
  });
});
