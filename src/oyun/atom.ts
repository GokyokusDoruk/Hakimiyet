/**
 * Uranyum ve atom bombası (TASARIM v0.6, kullanıcı kararı G17):
 * - Atom Bombası Tesisi, Kaynak dalında Uranyum alt dalı 5. seviye ister (insaat.ts).
 * - Tesisi olan ülke 50 uranyumla 1 bomba yapar.
 * - Bomba haritada herhangi bir eyalete atılır (menzil yok): hedefte ve ona komşu bütün eyaletlerde
 *   nüfus, binalar ve ordular sıfırlanır. Eyaletler sahibinde kalır.
 * - Bedeli: atanın bütün eyaletlerinde mutluluk -20. Savaşta olmadığı ülkeye atarsa savaş başlar.
 *   Botların tepkisi G20'de.
 */
import { HARITA } from '../veri/harita';
import { ATOM_BOMBASI } from '../veri/tablolar';
import type { OyunDurumu } from './durum';
import type { TurBaglami } from './tur';
import { savasta } from './savas';
import { sinirla } from './sayi';
import { anlasmalariBitir } from './ticaret';
import { botlarTepki } from './bot';

export const ATOM_MUTLULUK_BEDELI = 20;

/** Bombanın etkileyeceği eyaletler: hedef ve komşuları */
export const bombaAlani = (hedef: number): number[] => [hedef, ...HARITA.komsu[hedef]];

export const atomTesisiVar = (d: OyunDurumu, ulke: string): boolean =>
  d.eyaletler.some(e => e.sahip === ulke && (e.binalar.atomTesisi ?? 0) > 0);

export function bombaYap(d: OyunDurumu, ulke: string): void {
  const u = d.ulkeler[ulke];
  if (!atomTesisiVar(d, ulke)) throw new Error('Atom Bombası Tesisi gerekiyor');
  const uranyum = u.stok['Uranyum'] ?? 0;
  if (uranyum < ATOM_BOMBASI.uranyum) throw new Error(`${ATOM_BOMBASI.uranyum} uranyum gerekiyor (elinde ${uranyum})`);
  u.stok['Uranyum'] = uranyum - ATOM_BOMBASI.uranyum;
  u.atomBombasi += 1;
}

export interface BombaSonucu { eyaletler: number[]; olenBin: number; yokOlanOrduBin: number }

export function bombaAt(d: OyunDurumu, ulke: string, hedef: number, rapor?: TurBaglami['rapor']): BombaSonucu {
  const u = d.ulkeler[ulke];
  if (u.atomBombasi < 1) throw new Error('Atom bomban yok');
  if (!d.eyaletler[hedef]) throw new Error('Geçersiz hedef');
  if (d.eyaletler[hedef].sahip === ulke) throw new Error('Kendi eyaletine bomba atamazsın');
  u.atomBombasi -= 1;

  const alan = bombaAlani(hedef);
  let olenBin = 0, yokOlanOrduBin = 0;
  for (const id of alan) {
    const e = d.eyaletler[id];
    olenBin += e.nufusBin;
    e.nufusBin = 0;
    e.alinanAskerBin = 0;
    e.binalar = {};
    e.insaatSirasi = [];
  }
  for (const o of d.ordular) if (alan.includes(o.eyalet)) yokOlanOrduBin += o.askerBin;
  d.ordular = d.ordular.filter(o => !alan.includes(o.eyalet));

  // Bedel: mutluluk; savaşta olmadığın ülkelerle savaş başlar
  for (const e of d.eyaletler) if (e.sahip === ulke) e.mutluluk = sinirla(e.mutluluk - ATOM_MUTLULUK_BEDELI, 0, 100);
  const vurulan = new Set(alan.map(id => d.eyaletler[id].sahip).filter((s): s is string => s !== null && s !== ulke));
  for (const s of vurulan) {
    if (!d.ulkeler[s].hayatta || savasta(d, ulke, s)) continue;
    u.savaslar.push(s);
    d.ulkeler[s].savaslar.push(ulke);
    delete u.bahaneler[s];
    anlasmalariBitir(d, ulke, s);
  }

  // Bütün dünya tepki gösterir: botların tutumu düşer, gerginlik kalıcı olarak artar
  if (ulke === d.oyuncu) botlarTepki(d, -50);
  d.gerginlikEk += 20;
  const yaz = (metin: string) => rapor?.('savas', metin);
  if (ulke === d.oyuncu || [...vurulan].includes(d.oyuncu)) {
    yaz(`${HARITA.ulkeler[ulke].ad} ${HARITA.eyaletler[hedef].ad} eyaletine atom bombası attı: ${alan.length} eyalette `
      + `${olenBin.toLocaleString('tr-TR')} bin kişi öldü, ${yokOlanOrduBin.toLocaleString('tr-TR')}B asker yok oldu, bütün binalar yıkıldı.`);
  }
  return { eyaletler: alan, olenBin, yokOlanOrduBin };
}
