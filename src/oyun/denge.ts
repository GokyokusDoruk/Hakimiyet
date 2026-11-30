/**
 * Denge simülasyonu (G25): botların kendi aralarında oynadığı oyunlar ve ölçümler.
 * Oyuncu ülkesi de bot olarak oynar (izleyici modu); ekonomi, savaş ve oyun süresi ölçülür.
 */
import { HARITA } from '../veri/harita';
import { OYUN_SURELERI } from '../veri/tablolar';
import { yeniOyun, type OyunDurumu, type OyunSuresi } from './durum';
import { turuBitir } from './tur';
import { ekonomiDokumu } from './ekonomi';
import { gidaDengesi } from './gida';
import { enerjiPlanla } from './enerji';
import { hakimiyetPuani } from './sonuc';
import { dunyaGerginligi } from './bot';

export interface UlkeAnlik { ulke: string; eyalet: number; altin: number; altinNet: number; orduBin: number; mutluluk: number; baglilik: number; teknoloji: number; puan: number }
export interface Anlik { tur: number; gerginlik: number; savas: number; ozerk: number; olu: number; ulkeler: UlkeAnlik[] }

export interface SimulasyonSonucu {
  oyuncu: string;
  tohum: number;
  sure: OyunSuresi;
  bitisTuru: number;
  neden: string;
  kazanan: string | null;
  /** Tur başına ortalama süre (ms) */
  turMs: number;
  anliklar: Anlik[];
  /** Savaş ilanları (tur, iki taraf) */
  savaslar: { tur: number; a: string; b: string }[];
  /** Yıkılan ülkeler */
  yikilanlar: { tur: number; ulke: string }[];
  /** Oyuncu dahil yarışanların kıtlık ve enerji açığı yaşadığı tur sayısı */
  kitlikTuru: number;
  enerjiAcigiTuru: number;
}

const yarisanlar = (d: OyunDurumu) => Object.values(d.ulkeler).filter(u => u.rol !== 'pasif').map(u => u.anahtar);

function anlik(d: OyunDurumu): Anlik {
  const ulkeler = yarisanlar(d).map(ulke => {
    const e = d.eyaletler.filter(x => x.sahip === ulke);
    const ort = (f: (x: typeof e[number]) => number) => (e.length ? Math.round(e.reduce((s, x) => s + f(x), 0) / e.length) : 0);
    return {
      ulke, eyalet: e.length, altin: d.ulkeler[ulke].stok['Altın'] ?? 0, altinNet: d.ulkeler[ulke].hayatta ? ekonomiDokumu(d, ulke).net : 0,
      orduBin: d.ordular.filter(o => o.sahip === ulke).reduce((s, o) => s + o.askerBin, 0),
      mutluluk: ort(x => x.mutluluk), baglilik: ort(x => x.baglilik),
      teknoloji: Object.values(d.ulkeler[ulke].teknoloji).reduce((s, n) => s + n, 0),
      puan: d.ulkeler[ulke].hayatta ? hakimiyetPuani(d, ulke) : 0,
    };
  });
  const savas = new Set(Object.values(d.ulkeler).flatMap(u => u.savaslar.map(s => [u.anahtar, s].sort().join('-')))).size;
  return {
    tur: d.tur, gerginlik: dunyaGerginligi(d), savas, ozerk: d.eyaletler.filter(e => e.sahip === null).length,
    olu: Object.values(d.ulkeler).filter(u => u.rol !== 'pasif' && !u.hayatta).length, ulkeler,
  };
}

/** Bir oyunu baştan sona botlarla oynatır. */
export function simulasyon(oyuncu: string, tohum: number, sure: OyunSuresi = 'Normal', anlikAraligi = 30): SimulasyonSonucu {
  let d = yeniOyun({ oyuncu, tohum, sure, botSayisi: 10, oyuncuBot: true });
  const anliklar: Anlik[] = [anlik(d)];
  const savaslar: SimulasyonSonucu['savaslar'] = [];
  const yikilanlar: SimulasyonSonucu['yikilanlar'] = [];
  let kitlikTuru = 0, enerjiAcigiTuru = 0;
  const t0 = performance.now();
  const sinir = OYUN_SURELERI[sure].tur;
  while (!d.sonuc && d.tur < sinir) {
    const once = d;
    d = turuBitir(d);
    for (const u of yarisanlar(d)) {
      const yeni = d.ulkeler[u].savaslar.filter(s => !once.ulkeler[u].savaslar.includes(s));
      for (const s of yeni) if (u < s) savaslar.push({ tur: d.tur, a: u, b: s });
      if (once.ulkeler[u].hayatta && !d.ulkeler[u].hayatta) yikilanlar.push({ tur: d.tur, ulke: u });
      if (!d.ulkeler[u].hayatta) continue;
      if ((d.ulkeler[u].stok['Gıda'] ?? 0) === 0 && gidaDengesi(d, u).net < 0) kitlikTuru++;
      const p = enerjiPlanla(d, u);
      if (p.karsilanan < p.ihtiyac) enerjiAcigiTuru++;
    }
    if (d.tur % anlikAraligi === 0) anliklar.push(anlik(d));
  }
  if (d.tur % anlikAraligi !== 0) anliklar.push(anlik(d));
  return {
    oyuncu, tohum, sure, bitisTuru: d.tur, neden: d.sonuc?.neden ?? 'yok', kazanan: d.sonuc?.kazanan ?? null,
    turMs: Math.round(((performance.now() - t0) / Math.max(1, d.tur)) * 10) / 10,
    anliklar, savaslar, yikilanlar, kitlikTuru, enerjiAcigiTuru,
  };
}

const ad = (u: string) => HARITA.ulkeler[u]?.ad ?? u;

/** Simülasyon sonuçlarından Markdown rapor */
export function raporYaz(sonuclar: SimulasyonSonucu[]): string {
  const satirlar: string[] = ['# Denge simülasyonu', '', `${sonuclar.length} oyun, 10 bot + bot olarak oynayan oyuncu ülkesi.`, ''];
  satirlar.push('| Oyuncu ülkesi | Tohum | Bitiş | Neden | Kazanan | Savaş ilanı | Yıkılan | Kıtlık turu | Enerji açığı turu | ms/tur |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const s of sonuclar) {
    satirlar.push(`| ${ad(s.oyuncu)} | ${s.tohum} | ${s.bitisTuru} | ${s.neden} | ${s.kazanan ? ad(s.kazanan) : '-'} | ${s.savaslar.length} | ${s.yikilanlar.map(y => ad(y.ulke)).join(', ') || '-'} | ${s.kitlikTuru} | ${s.enerjiAcigiTuru} | ${s.turMs} |`);
  }
  for (const s of sonuclar) {
    satirlar.push('', `## ${ad(s.oyuncu)} (tohum ${s.tohum})`, '');
    satirlar.push('| Tur | Gerginlik | Süren savaş | Özerk eyalet | Yıkılan |', '|---|---|---|---|---|');
    for (const a of s.anliklar) satirlar.push(`| ${a.tur} | %${a.gerginlik} | ${a.savas} | ${a.ozerk} | ${a.olu} |`);
    const son = s.anliklar[s.anliklar.length - 1], ilk = s.anliklar[0];
    satirlar.push('', '| Ülke | Eyalet (baş → son) | Altın (son) | Altın/tur (baş → son) | Ordu (baş → son) | Mutluluk | Bağlılık | Teknoloji | Puan |', '|---|---|---|---|---|---|---|---|---|');
    for (const u of [...son.ulkeler].sort((a, b) => b.puan - a.puan)) {
      const b = ilk.ulkeler.find(x => x.ulke === u.ulke)!;
      satirlar.push(`| ${ad(u.ulke)}${u.ulke === s.oyuncu ? ' (oyuncu)' : ''} | ${b.eyalet} → ${u.eyalet} | ${u.altin.toLocaleString('tr-TR')} | ${b.altinNet} → ${u.altinNet} | ${b.orduBin} → ${u.orduBin} | %${u.mutluluk} | %${u.baglilik} | ${u.teknoloji} | ${u.puan} |`);
    }
  }
  return satirlar.join('\n') + '\n';
}
