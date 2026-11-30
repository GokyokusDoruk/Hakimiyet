import { describe, expect, it } from 'vitest';
import { HARITA } from '../veri/harita';
import { yeniOyun } from './durum';
import { atomTesisiVar, bombaAlani, bombaAt, bombaYap } from './atom';
import { insaatSecenekleri } from './insaat';
import { savasta } from './savas';

describe('atom bombası', () => {
  it('tesis Uranyum 5. seviye ister', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    const id = d.ulkeler.Turkey.baskent;
    const tesis = () => insaatSecenekleri(d, 'Turkey', id).find(s => s.bina.id === 'atomTesisi')!;
    expect(tesis().engel).toBeDefined();
    d.ulkeler.Turkey.teknoloji['kaynak/Uranyum'] = 5;
    expect(tesis().engel).toBeUndefined();
  });

  it('bomba 50 uranyum ve tesis ister', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    expect(() => bombaYap(d, 'Turkey')).toThrow('Tesisi');
    d.eyaletler[d.ulkeler.Turkey.baskent].binalar.atomTesisi = 1;
    expect(atomTesisiVar(d, 'Turkey')).toBe(true);
    d.ulkeler.Turkey.stok['Uranyum'] = 49;
    expect(() => bombaYap(d, 'Turkey')).toThrow('50 uranyum');
    d.ulkeler.Turkey.stok['Uranyum'] = 60;
    bombaYap(d, 'Turkey');
    expect(d.ulkeler.Turkey.atomBombasi).toBe(1);
    expect(d.ulkeler.Turkey.stok['Uranyum']).toBe(10);
  });

  it('hedef ve komşuları sıfırlanır, sahipleri değişmez; atan mutluluk kaybeder, savaş başlar', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    d.ulkeler.Turkey.atomBombasi = 1;
    const hedef = d.ulkeler.Greece.baskent;
    const alan = bombaAlani(hedef);
    expect(alan).toEqual([hedef, ...HARITA.komsu[hedef]]);
    const sahipler = alan.map(id => d.eyaletler[id].sahip);
    const mutluluk = d.eyaletler[d.ulkeler.Turkey.baskent].mutluluk;
    const sonuc = bombaAt(d, 'Turkey', hedef);
    expect(sonuc.olenBin).toBeGreaterThan(0);
    expect(sonuc.yokOlanOrduBin).toBeGreaterThan(0);
    for (const id of alan) {
      expect(d.eyaletler[id].nufusBin).toBe(0);
      expect(d.eyaletler[id].binalar).toEqual({});
      expect(d.ordular.some(o => o.eyalet === id)).toBe(false);
    }
    expect(alan.map(id => d.eyaletler[id].sahip)).toEqual(sahipler);
    expect(d.eyaletler[d.ulkeler.Turkey.baskent].mutluluk).toBe(mutluluk - 20);
    expect(savasta(d, 'Turkey', 'Greece')).toBe(true);
    expect(d.ulkeler.Turkey.atomBombasi).toBe(0);
    expect(() => bombaAt(d, 'Turkey', hedef)).toThrow('bomban yok');
  });

  it('kendi eyaletine atılmaz', () => {
    const d = yeniOyun({ oyuncu: 'Turkey' });
    d.ulkeler.Turkey.atomBombasi = 1;
    expect(() => bombaAt(d, 'Turkey', d.ulkeler.Turkey.baskent)).toThrow('Kendi');
  });
});
