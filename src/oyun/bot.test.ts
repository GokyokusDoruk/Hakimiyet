import { describe, expect, it, vi } from 'vitest';
import { yeniOyun } from './durum';
import { turuBitir } from './tur';
import { botSec, dunyaGerginligi, lider } from './bot';
import { savasAc, bahaneKalan, savasta } from './savas';
import { teklifKontrol } from './ticaret';

const botlu = () => yeniOyun({ oyuncu: 'Turkey', botSayisi: 10 });

describe('bot kurulumu', () => {
  it('en fazla 10 bot; oyuncuya en yakınlar önce, sonra en kalabalıklar', () => {
    const b = botSec('Turkey', 10);
    expect(new Set(b).size).toBe(10);
    expect(b).not.toContain('Turkey');
    expect(b.slice(0, 6)).toContain('Greece');
    expect(b).toContain('China');
    expect(botSec('Turkey', 50)).toHaveLength(10);
  });

  it('botlar rol ve tip alır; 6 tipin hepsi var; diğerleri pasif', () => {
    const d = botlu();
    const botlar = Object.values(d.ulkeler).filter(u => u.rol === 'bot');
    expect(botlar).toHaveLength(10);
    expect(new Set(botlar.map(u => `${u.botTipi!.savas}${u.botTipi!.ticaret}`)).size).toBe(6);
    expect(Object.values(d.ulkeler).filter(u => u.rol === 'pasif').length).toBeGreaterThan(200);
    expect(yeniOyun({ oyuncu: 'Turkey' }).ulkeler.Greece.rol).toBe('pasif');
  });
});

describe('dünya', () => {
  it('gerginlik: ilk 30 tur 0, 90. turda 100; olaylar ekler', () => {
    const d = botlu();
    expect(dunyaGerginligi(d)).toBe(0);
    d.tur = 60;
    expect(dunyaGerginligi(d)).toBe(50);
    d.tur = 90;
    expect(dunyaGerginligi(d)).toBe(100);
    d.tur = 40; d.gerginlikEk = 20;
    expect(dunyaGerginligi(d)).toBe(37);
  });

  it('lider: dünya eyaletlerinin %25\'inden fazlası', () => {
    const d = botlu();
    expect(lider(d)).toBeNull();
    for (let i = 0; i < 100; i++) d.eyaletler[i].sahip = 'Turkey';
    expect(lider(d)).toBe('Turkey');
  });
});

describe('bot davranışı', () => {
  it('oyuncu savaş açınca hedef bot düşman olur, diğerleri tutum kaybeder; güvenmeyen bot ticaret etmez', () => {
    const d = botlu();
    savasAc(d, 'Turkey', 'Greece', true);
    expect(d.ulkeler.Greece.tutum).toBe(-100);
    const baska = Object.values(d.ulkeler).find(u => u.rol === 'bot' && u.anahtar !== 'Greece')!;
    expect(baska.tutum).toBe(-10);
    d.ulkeler.Bulgaria.tutum = -60;
    if (d.ulkeler.Bulgaria.rol === 'bot') {
      expect(teklifKontrol(d, 'Turkey', { ortak: 'Bulgaria', ver: 'Gıda', al: 'Demir', kat: 1, duzenli: false })).toContain('güvenmiyor');
    }
  });

  it('lidere sınırı olan botlar ona bahane hazırlar', () => {
    let d = botlu();
    for (const e of d.eyaletler) e.askereAlma = 0;
    let n = 0;
    for (const e of d.eyaletler) if (n < 100 && e.sahip !== 'Greece' && !['Bulgaria', 'Syria', 'Cyprus'].includes(e.sahip ?? '')) { e.sahip = 'Turkey'; n++; }
    d = turuBitir(d);
    expect(bahaneKalan(d, 'Greece', 'Turkey')).not.toBeNull();
  });

  it('güçlü saldırgan bot gerginlik yükselince zayıf komşusuna savaş açar ve saldırır', () => {
    let d = botlu();
    const g = d.ulkeler.Greece;
    g.botTipi = { savas: 'Saldırgan', ticaret: false };
    d.ordular.find(o => o.sahip === 'Greece')!.askerBin = 2000;
    d.gerginlikEk = 100;
    let savas = false;
    for (let i = 0; i < 40 && !savas; i++) { d = turuBitir(d); savas = d.ulkeler.Greece.savaslar.length > 0; }
    expect(savas).toBe(true);
    const dusman = d.ulkeler.Greece.savaslar[0];
    expect(savasta(d, dusman, 'Greece')).toBe(true);
    for (let i = 0; i < 6; i++) d = turuBitir(d);
    expect(d.eyaletler.filter(e => e.sahip === 'Greece').length).toBeGreaterThan(2);
  });

  it('60 tur 10 botla hatasız ve tekrarlanabilir oynanır', () => {
    const uyari = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let a = botlu(), b = botlu();
    for (let i = 0; i < 60; i++) { a = turuBitir(a); b = turuBitir(b); }
    expect(uyari).not.toHaveBeenCalled();
    uyari.mockRestore();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  }, 60000);
});
