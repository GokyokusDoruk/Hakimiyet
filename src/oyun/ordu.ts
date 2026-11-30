/**
 * Ordu (TASARIM 7, v0.4, v0.5, v0.6): askere alma (nüfus + demir), başkentte toplanma,
 * bölme ve birleştirme (en az 10 bin), komşu eyaletlere yürüme, petrol cezası.
 * Yabancı topraklara girmek, çarpışma ve fetih savas.ts'de (G12).
 */
import { HARITA } from '../veri/harita';
import {
  ASKER_BASINA_DEMIR_BIN, ASKERE_ALMA_HIZI, ASKERE_ALMA_SEVIYELERI, EN_KUCUK_ORDU_BIN, ORDU_PETROL_BIN, PETROLSUZ, YONETIM,
} from '../veri/tablolar';
import type { EyaletDurumu, OyunDurumu, Ordu } from './durum';
import type { Rastgele } from './rastgele';
import type { TurBaglami } from './tur';
import { etki } from './ekonomi';
import { olasilikla } from './gida';
import { eyaleteGir, girebilir } from './savas';
import { sanayiEtkisi } from './teknoloji';
import { yuvarla } from './sayi';

const bin = (n: number) => `${n.toLocaleString('tr-TR')}B`;

// ---------- Askere alma ----------

/** Eyaletin askere alma hedefi (bin): nüfusun (alınanlar dahil) seviye oranı × yönetim çarpanı. */
export function askerHedefi(d: OyunDurumu, e: EyaletDurumu): number {
  if (e.sahip === null) return 0;
  const oran = (ASKERE_ALMA_SEVIYELERI[e.askereAlma].binde / 1000) * YONETIM[d.ulkeler[e.sahip].yonetim].askereAlma;
  return yuvarla((e.nufusBin + e.alinanAskerBin) * oran);
}

/** Bu tur alınması beklenen asker (bin, küsuratlı): hedefle alınan arasındaki farkın onda biri × ülke özelliği. */
export function askereAlmaBeklentisi(d: OyunDurumu, e: EyaletDurumu): number {
  if (e.sahip === null) return 0;
  const fark = askerHedefi(d, e) - e.alinanAskerBin;
  if (fark <= 0) return 0;
  return Math.min(e.nufusBin, fark * ASKERE_ALMA_HIZI * (1 + etki(e.sahip, 'orduArtis') / 100));
}

/** Yeni asker için gereken demir: her 5 bin asker için 1 (en yakına yuvarlanır). */
export const askerDemiri = (askerBin: number): number => yuvarla(askerBin / ASKER_BASINA_DEMIR_BIN);

export interface AskereAlmaTahmini { askerBin: number; demir: number; demirYetmiyor: boolean }

/** Ülkenin gelecek turda alacağı asker ve harcayacağı demir (beklenen değer). */
export function askereAlmaTahmini(d: OyunDurumu, ulke: string): AskereAlmaTahmini {
  const istenen = yuvarla(d.eyaletler.filter(e => e.sahip === ulke).reduce((s, e) => s + askereAlmaBeklentisi(d, e), 0));
  const demir = d.ulkeler[ulke].stok['Demir'] ?? 0;
  const askerBin = Math.min(istenen, demir * ASKER_BASINA_DEMIR_BIN);
  return { askerBin, demir: askerDemiri(askerBin), demirYetmiyor: askerBin < istenen };
}

export function askereAlmaAyarla(d: OyunDurumu, ulke: string, eyalet: number, seviye: number): void {
  const e = d.eyaletler[eyalet];
  if (!e || e.sahip !== ulke) throw new Error('Bu eyalet senin değil');
  if (!Number.isInteger(seviye) || seviye < 0 || seviye >= ASKERE_ALMA_SEVIYELERI.length) throw new Error(`Geçersiz seviye: ${seviye}`);
  e.askereAlma = seviye;
}

/** Başkentte duran (yürümeyen) ilk ordu */
const baskenttekiOrdu = (d: OyunDurumu, ulke: string): Ordu | undefined =>
  d.ordular.find(o => o.sahip === ulke && o.eyalet === d.ulkeler[ulke].baskent && !o.rota?.length);

/** Askere alınanları ülke çapında demire göre kısar, nüfustan düşer ve başkentte toplar. */
function askerAl(d: OyunDurumu, ulke: string, r: Rastgele): { askerBin: number; demir: number; kisildi: boolean } {
  const u = d.ulkeler[ulke];
  const eyaletler = d.eyaletler.filter(e => e.sahip === ulke);
  const istenen = eyaletler.map(e => olasilikla(askereAlmaBeklentisi(d, e), r));
  const toplam = istenen.reduce((s, n) => s + n, 0);
  if (toplam === 0) return { askerBin: 0, demir: 0, kisildi: false };
  const izin = Math.min(toplam, (u.stok['Demir'] ?? 0) * ASKER_BASINA_DEMIR_BIN);
  let alinan = 0;
  eyaletler.forEach((e, i) => {
    const n = Math.min(e.nufusBin, izin === toplam ? istenen[i] : Math.floor((istenen[i] * izin) / toplam));
    e.nufusBin -= n;
    e.alinanAskerBin += n;
    alinan += n;
  });
  const demir = Math.min(u.stok['Demir'] ?? 0, askerDemiri(alinan));
  u.stok['Demir'] = (u.stok['Demir'] ?? 0) - demir;

  // Yeni askerler başkentte: oradaki orduya katılır, yoksa 10 bini bulunca yeni ordu olur
  u.toplananAskerBin += alinan;
  const ordu = baskenttekiOrdu(d, ulke);
  if (ordu) { ordu.askerBin += u.toplananAskerBin; u.toplananAskerBin = 0; }
  else if (u.toplananAskerBin >= EN_KUCUK_ORDU_BIN) {
    d.ordular.push({ id: d.sonrakiOrduId++, sahip: ulke, eyalet: u.baskent, askerBin: u.toplananAskerBin });
    u.toplananAskerBin = 0;
  }
  return { askerBin: alinan, demir, kisildi: izin < toplam };
}

/** Tur aşaması (Ordu artışı): bütün yaşayan ülkelerde askere alma. */
export function askereAlmaAsamasi({ d, r, rapor }: TurBaglami): void {
  for (const u of Object.values(d.ulkeler)) {
    if (!u.hayatta) continue;
    const sonuc = askerAl(d, u.anahtar, r);
    if (u.anahtar !== d.oyuncu) continue;
    if (sonuc.askerBin) rapor('bilgi', `Askere alındı: ${bin(sonuc.askerBin)}, ${sonuc.demir} demir harcandı. Yeni askerler başkentte toplandı.`);
    if (sonuc.kisildi) rapor('uyari', 'Demir yetmediği için askere alma yarıda kaldı.');
  }
}

// ---------- Petrol ----------

/** Yürüyen bir ordunun tur başı petrol ihtiyacı */
export function orduPetrolu(o: Ordu, d?: OyunDurumu): number {
  if (!o.rota?.length) return 0;
  // Sanayi her seviyede -%10, Verimli Motor atılımı -%50
  const carpan = d ? Math.max(0, 1 - 0.1 * sanayiEtkisi(d, o.sahip)) * (d.ulkeler[o.sahip].atilimlar.includes('motor') ? 0.5 : 1) : 1;
  return Math.max(1, Math.ceil((o.askerBin / ORDU_PETROL_BIN) * carpan));
}

export const orduPetrolIhtiyaci = (d: OyunDurumu, ulke: string): number =>
  d.ordular.filter(o => o.sahip === ulke).reduce((s, o) => s + orduPetrolu(o, d), 0);

/** Petrol oranına göre güç çarpanı: tam petrolde 1, petrolsüz 0,5. */
export const gucCarpani = (oran: number): number => PETROLSUZ.gucCarpani + (1 - PETROLSUZ.gucCarpani) * oran;

/** Bir turda alınan yol, üçte bir birimle: tam petrolde 3 (1 tur), petrolsüz 1 (3 tur). */
export const turlukIlerleme = (oran: number): number => yuvarla(1 + 2 * oran);

/** Bir eyalet geçmenin kaç tur süreceği */
export const adimTuru = (oran: number): number => Math.ceil(3 / turlukIlerleme(oran));

// ---------- Emirler ----------

function orduBul(d: OyunDurumu, ulke: string, id: number): Ordu {
  const o = d.ordular.find(x => x.id === id);
  if (!o || o.sahip !== ulke) throw new Error('Bu ordu senin değil');
  return o;
}

/**
 * Girilebilen eyaletlerden (kendi, özerk, savaştığın ülke) geçen en kısa yol (başlangıç hariç). Yoksa null.
 * ekUlke verilirse o ülkeyle savaştaymış gibi aranır (savaş açmadan önce yol var mı diye bakmak için).
 */
export function rotaBul(d: OyunDurumu, ulke: string, baslangic: number, hedef: number, ekUlke?: string): number[] | null {
  if (baslangic === hedef) return [];
  const izin = (sahip: string | null) => girebilir(d, ulke, sahip) || (ekUlke !== undefined && sahip === ekUlke);
  if (!izin(d.eyaletler[hedef].sahip)) return null;
  const onceki = new Map<number, number>([[baslangic, -1]]);
  const kuyruk = [baslangic];
  while (kuyruk.length) {
    const a = kuyruk.shift()!;
    for (const b of HARITA.komsu[a]) {
      if (onceki.has(b) || !izin(d.eyaletler[b].sahip)) continue;
      onceki.set(b, a);
      if (b === hedef) {
        const yol = [b];
        for (let x = a; x !== baslangic; x = onceki.get(x)!) yol.unshift(x);
        return yol;
      }
      kuyruk.push(b);
    }
  }
  return null;
}

/** Ordunun bulunduğu yerden yürüyerek varabileceği bütün eyaletler (kendi, özerk, savaştığın ülke). */
export function gidilebilirEyaletler(d: OyunDurumu, ulke: string, baslangic: number): number[] {
  const goruldu = new Set<number>([baslangic]);
  const kuyruk = [baslangic];
  while (kuyruk.length) {
    const a = kuyruk.shift()!;
    for (const b of HARITA.komsu[a]) {
      if (goruldu.has(b) || !girebilir(d, ulke, d.eyaletler[b].sahip)) continue;
      goruldu.add(b);
      kuyruk.push(b);
    }
  }
  goruldu.delete(baslangic);
  return [...goruldu];
}

/** Hedef, savaşta olmadığın bir ülkenin; önce savaş açmak gerekir. */
export class SavasGerekli extends Error {
  constructor(readonly ulke: string) { super(`${HARITA.ulkeler[ulke]?.ad ?? ulke} ile savaşta değilsin`); }
}

export function yuruyusEmri(d: OyunDurumu, ulke: string, orduId: number, hedef: number): number[] {
  const o = orduBul(d, ulke, orduId);
  const rota = rotaBul(d, ulke, o.eyalet, hedef);
  if (rota === null) {
    const sahip = d.eyaletler[hedef].sahip;
    if (sahip !== null && sahip !== ulke && rotaBul(d, ulke, o.eyalet, hedef, sahip) !== null) throw new SavasGerekli(sahip);
    throw new Error('Oraya yol yok: araya savaşta olmadığın ülkeler giriyor');
  }
  if (rota.length === 0) { durdur(d, ulke, orduId); return rota; }
  o.rota = rota;
  o.ilerleme = 0;
  return rota;
}

export function durdur(d: OyunDurumu, ulke: string, orduId: number): void {
  const o = orduBul(d, ulke, orduId);
  delete o.rota;
  delete o.ilerleme;
}

/** Ordudan miktar kadar askeri ayırıp aynı eyalette yeni bir ordu yapar. İki parça da en az 10 bin olmalı. */
export function orduBol(d: OyunDurumu, ulke: string, orduId: number, miktarBin: number): Ordu {
  const o = orduBul(d, ulke, orduId);
  if (!Number.isInteger(miktarBin) || miktarBin < EN_KUCUK_ORDU_BIN || o.askerBin - miktarBin < EN_KUCUK_ORDU_BIN) {
    throw new Error(`Her parça en az ${EN_KUCUK_ORDU_BIN} bin asker olmalı`);
  }
  o.askerBin -= miktarBin;
  const yeni: Ordu = { id: d.sonrakiOrduId++, sahip: ulke, eyalet: o.eyalet, askerBin: miktarBin };
  d.ordular.push(yeni);
  return yeni;
}

/** Eyaletteki duran kendi ordularını en küçük numaralıda birleştirir. */
export function orduBirlestir(d: OyunDurumu, ulke: string, eyalet: number): Ordu | null {
  const burada = d.ordular.filter(o => o.sahip === ulke && o.eyalet === eyalet && !o.rota?.length);
  if (burada.length < 2) return burada[0] ?? null;
  const ana = burada.reduce((a, b) => (b.id < a.id ? b : a));
  for (const o of burada) if (o !== ana) ana.askerBin += o.askerBin;
  d.ordular = d.ordular.filter(o => o === ana || !burada.includes(o));
  return ana;
}

// ---------- Tur aşaması: hareket ----------

/**
 * Yürüyen ordular petrol yakar (ordu enerjiden önce alır), petrol oranına göre ilerler.
 * Yabancı eyalete adım atınca savaş yoksa durur; savaş varsa çarpışır ya da eyaleti alır.
 */
export function hareketAsamasi({ d, r, rapor }: TurBaglami): void {
  for (const u of Object.values(d.ulkeler)) {
    if (!u.hayatta) continue;
    const ihtiyac = orduPetrolIhtiyaci(d, u.anahtar);
    const stok = u.stok['Petrol'] ?? 0;
    u.petrolOrani = ihtiyac > 0 ? Math.min(1, stok / ihtiyac) : 1;
    if (ihtiyac > 0) u.stok['Petrol'] = stok - Math.min(stok, ihtiyac);
    const benim = u.anahtar === d.oyuncu;
    if (benim && u.petrolOrani < 1) {
      rapor('uyari', `Petrol yetmedi: ordular %${Math.round(u.petrolOrani * 100)} petrolle yürüyor, güçleri %${Math.round(gucCarpani(u.petrolOrani) * 100)}.`);
    }
    for (const o of [...d.ordular]) {
      if (o.sahip !== u.anahtar || !o.rota?.length || !d.ordular.includes(o)) continue;
      o.ilerleme = (o.ilerleme ?? 0) + turlukIlerleme(u.petrolOrani);
      if (o.ilerleme < 3) continue;
      const sonraki = o.rota[0];
      if (!girebilir(d, u.anahtar, d.eyaletler[sonraki].sahip)) {
        delete o.rota; delete o.ilerleme;
        if (benim) rapor('uyari', `Ordu ${o.id} durdu: ${HARITA.eyaletler[sonraki].ad} ülkesiyle savaşta değilsin.`);
        continue;
      }
      if (!eyaleteGir(d, o, sonraki, r, rapor)) continue; // çarpışmayı kaybetti, ordu yok oldu
      o.eyalet = sonraki;
      o.rota.shift();
      o.ilerleme = 0;
      if (!o.rota.length) {
        delete o.rota; delete o.ilerleme;
        if (benim) rapor('bilgi', `Ordu ${o.id} (${bin(o.askerBin)}) ${HARITA.eyaletler[o.eyalet].ad} eyaletine vardı.`);
      }
    }
  }
}
