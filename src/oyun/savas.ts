/**
 * Savaş (TASARIM 7.1, v0.5, v0.6): savaş bahanesi (5 tur) ya da sürpriz savaş, çarpışma, fetih,
 * başkent alınınca stokların aktarılması. Bu dosyadaki sayılar taslaktır (G25'te dengelenecek).
 */
import { HARITA } from '../veri/harita';
import { SAVAS_BAHANESI_TUR, type Kaynak } from '../veri/tablolar';
import type { OyunDurumu, Ordu } from './durum';
import type { Rastgele } from './rastgele';
import type { TurBaglami } from './tur';
import { etki } from './ekonomi';
import { gucCarpani } from './ordu';
import { sinirla, yuvarla } from './sayi';
import { anlasmalariBitir } from './ticaret';
import { botlarTepki, tutumDegistir } from './bot';

/** Savaş açmanın mutluluk bedeli (bütün eyaletlerde, puan) */
export const SAVAS_MUTLULUK = { bahane: 5, surpriz: 15 } as const;
/** Fethedilen eyaletin başlangıç bağlılığı (TASARIM 4.2) */
export const FETIH_BAGLILIGI = 10;
/** Kale savunmayı 2 katına çıkarır (v0.6) */
export const KALE_CARPANI = 2;
/** Atılımlar: drone saldırıyı, tank savunmayı ×1,5 yapar */
export const ATILIM_CARPANI = 1.5;
/** Çarpışmada küçük şans: güç ×0,9–1,1 */
export const SANS = 0.1;
/** Özerk eyaletin milis gücü: nüfusun binde 3'ü kadar asker gibi savunur */
export const MILIS_ORANI = 0.003;
/** Kazanan, kaybedenin gücünün bu oranı kadar güç kaybeder ([AÇIK] karar: yarısı) */
export const KAZANAN_KAYBI = 0.5;

const ad = (ulke: string | null) => (ulke === null ? 'Özerk bölge' : HARITA.ulkeler[ulke]?.ad ?? ulke);
const bin = (n: number) => `${n.toLocaleString('tr-TR')}B`;

export const savasta = (d: OyunDurumu, a: string, b: string): boolean => d.ulkeler[a]?.savaslar.includes(b) ?? false;

/** Bu ülkenin ordusu bu sahibin eyaletine girebilir mi (kendisi, özerk ya da savaştığı ülke) */
export const girebilir = (d: OyunDurumu, ulke: string, sahip: string | null): boolean =>
  sahip === ulke || sahip === null || savasta(d, ulke, sahip);

/** Bahane hazır olana kadar kalan tur (yoksa null, hazırsa 0) */
export function bahaneKalan(d: OyunDurumu, ulke: string, hedef: string): number | null {
  const hazir = d.ulkeler[ulke].bahaneler[hedef];
  return hazir === undefined ? null : Math.max(0, hazir - d.tur);
}

function mutlulukDusur(d: OyunDurumu, ulke: string, puan: number): void {
  for (const e of d.eyaletler) if (e.sahip === ulke) e.mutluluk = sinirla(e.mutluluk - puan, 0, 100);
}

function hedefKontrol(d: OyunDurumu, ulke: string, hedef: string): void {
  if (ulke === hedef) throw new Error('Kendinle savaşamazsın');
  if (!d.ulkeler[hedef]?.hayatta) throw new Error('Bu ülke artık yok');
  if (savasta(d, ulke, hedef)) throw new Error(`${ad(hedef)} ile zaten savaştasın`);
}

/** Savaş bahanesi üretir: 5 tur sonra savaş ilan edilebilir. Az mutluluk kaybı. */
export function bahaneUret(d: OyunDurumu, ulke: string, hedef: string): void {
  hedefKontrol(d, ulke, hedef);
  if (bahaneKalan(d, ulke, hedef) !== null) throw new Error('Bu ülkeye zaten bahane hazırlanıyor');
  d.ulkeler[ulke].bahaneler[hedef] = d.tur + SAVAS_BAHANESI_TUR;
  if (ulke === d.oyuncu) tutumDegistir(d, hedef, -30);
  mutlulukDusur(d, ulke, SAVAS_MUTLULUK.bahane);
}

/** Savaş açar. Sürpriz değilse hazır bir bahane gerekir. Sürpriz savaş çok mutluluk götürür. */
export function savasAc(d: OyunDurumu, ulke: string, hedef: string, surpriz: boolean): void {
  hedefKontrol(d, ulke, hedef);
  if (!surpriz && bahaneKalan(d, ulke, hedef) !== 0) throw new Error('Savaş bahanesi henüz hazır değil');
  d.ulkeler[ulke].savaslar.push(hedef);
  d.ulkeler[hedef].savaslar.push(ulke);
  delete d.ulkeler[ulke].bahaneler[hedef];
  if (surpriz) mutlulukDusur(d, ulke, SAVAS_MUTLULUK.surpriz);
  anlasmalariBitir(d, ulke, hedef);
  if (ulke === d.oyuncu) botlarTepki(d, surpriz ? -10 : -5, hedef, -100);
}

// ---------- Güç ----------

const askeriSeviye = (d: OyunDurumu, ulke: string) => d.ulkeler[ulke].teknoloji['askeri'] ?? 0;
const atilim = (d: OyunDurumu, ulke: string, id: string) => (d.ulkeler[ulke].atilimlar.includes(id) ? ATILIM_CARPANI : 1);

/** Saldırı gücü = asker × (1 + Askerî × 0,1) × ülke özelliği × drone × petrol */
export function saldiriGucu(d: OyunDurumu, o: Ordu): number {
  const u = o.sahip;
  return o.askerBin * (1 + askeriSeviye(d, u) * 0.1) * (1 + etki(u, 'saldiri') / 100) * atilim(d, u, 'drone') * gucCarpani(d.ulkeler[u].petrolOrani);
}

/** Savunma gücü = asker × (1 + Askerî × 0,1) × ülke özelliği × kale (kendi eyaletinde) × tank × petrol */
export function savunmaGucu(d: OyunDurumu, o: Ordu): number {
  const u = o.sahip, e = d.eyaletler[o.eyalet];
  const kale = e.sahip === u && (e.binalar.kale ?? 0) > 0 ? KALE_CARPANI : 1;
  return o.askerBin * (1 + askeriSeviye(d, u) * 0.1) * (1 + etki(u, 'savunma') / 100) * kale * atilim(d, u, 'tank') * gucCarpani(d.ulkeler[u].petrolOrani);
}

// ---------- Fetih ----------

/**
 * Eyaleti yeni sahibine geçirir. Başkentse eski sahibin bütün stoğu fatihe geçer ve eski sahip yıkılır:
 * kalan eyaletleri özerk olur, orduları dağılır.
 */
export function fethet(d: OyunDurumu, eyalet: number, fatih: string, rapor: TurBaglami['rapor']): void {
  const e = d.eyaletler[eyalet];
  const eski = e.sahip;
  e.sahip = fatih;
  // Özerk eyalet ele geçirilince bağlılık %0'dan başlar (TASARIM 4.4)
  e.baglilik = e.cekirdek === fatih ? 100 : eski === null ? 0 : FETIH_BAGLILIGI;
  e.politika = 'hosgoru';
  e.insaatSirasi = [];
  e.alinanAskerBin = 0;
  e.enerjiAcik = true;
  const oyuncu = fatih === d.oyuncu || eski === d.oyuncu;
  if (oyuncu) rapor('savas', `${HARITA.eyaletler[eyalet].ad} ${fatih === d.oyuncu ? 'ele geçirildi' : `${ad(fatih)} tarafından alındı`}.`);
  if (eski === null) return;
  const u = d.ulkeler[eski];
  if (u.baskent !== eyalet || !u.hayatta) return;

  // Başkent düştü: stok aktarımı
  const ganimet = Object.entries(u.stok).filter(([, n]) => (n ?? 0) > 0) as [Kaynak, number][];
  const fatihStok = d.ulkeler[fatih].stok;
  for (const [k, n] of ganimet) fatihStok[k] = (fatihStok[k] ?? 0) + n;
  u.stok = {};
  u.hayatta = false;
  for (const x of d.eyaletler) if (x.sahip === eski) x.sahip = null;
  d.ordular = d.ordular.filter(o => o.sahip !== eski);
  for (const v of Object.values(d.ulkeler)) v.savaslar = v.savaslar.filter(s => s !== eski);
  u.savaslar = [];
  if (fatih === d.oyuncu) {
    rapor('savas', `${ad(eski)} başkenti ${HARITA.eyaletler[eyalet].ad} düştü. Stokları sana geçti: ${ganimet.map(([k, n]) => `${n.toLocaleString('tr-TR')} ${k}`).join(', ') || 'boş'}. Kalan eyaletleri özerk oldu.`);
  } else if (eski === d.oyuncu) {
    rapor('savas', `Başkentin ${HARITA.eyaletler[eyalet].ad} ${ad(fatih)} tarafından alındı.`);
  }
}

// ---------- Çarpışma ----------

export interface CarpismaSonucu { saldiranKazandi: boolean; saldiri: number; savunma: number; kayipBin: number }

/**
 * Saldıran ordu, eyaletteki savunan orduların hepsiyle çarpışır. Güçlü olan kazanır, kaybedenin
 * orduları tamamen yok olur. Kazanan, kaybedenin gücünün yarısı kadar güç kaybeder (asker olarak).
 */
export function carpis(d: OyunDurumu, saldiran: Ordu, savunanlar: Ordu[], r: Rastgele): CarpismaSonucu {
  const sans = () => 1 - SANS + r.sonraki() * 2 * SANS;
  const saldiri = saldiriGucu(d, saldiran) * sans();
  const savunma = savunanlar.reduce((s, o) => s + savunmaGucu(d, o), 0) * sans();
  const saldiranKazandi = saldiri > savunma;
  const [kazananGuc, kaybedenGuc] = saldiranKazandi ? [saldiri, savunma] : [savunma, saldiri];
  const oran = Math.min(1, (KAZANAN_KAYBI * kaybedenGuc) / kazananGuc);
  let kayipBin = 0;
  if (saldiranKazandi) {
    kayipBin = yuvarla(saldiran.askerBin * oran);
    saldiran.askerBin -= kayipBin;
    d.ordular = d.ordular.filter(o => !savunanlar.includes(o));
  } else {
    for (const o of savunanlar) { const k = yuvarla(o.askerBin * oran); o.askerBin -= k; kayipBin += k; }
    d.ordular = d.ordular.filter(o => o !== saldiran && o.askerBin > 0);
  }
  if (saldiran.askerBin <= 0) d.ordular = d.ordular.filter(o => o !== saldiran);
  return { saldiranKazandi, saldiri: yuvarla(saldiri), savunma: yuvarla(savunma), kayipBin };
}

/**
 * Ordu yabancı bir eyalete adım attı. Savaş yoksa durur. Savunan yoksa eyalet alınır;
 * varsa çarpışma olur. Ordu eyalete girebildiyse true döner.
 */
export function eyaleteGir(d: OyunDurumu, o: Ordu, eyalet: number, r: Rastgele, rapor: TurBaglami['rapor']): boolean {
  const e = d.eyaletler[eyalet];
  if (e.sahip === o.sahip) return true;
  if (!girebilir(d, o.sahip, e.sahip)) return false;
  const savunanlar = d.ordular.filter(x => x.eyalet === eyalet && x.sahip === e.sahip);
  const ilgili = o.sahip === d.oyuncu || e.sahip === d.oyuncu;
  if (e.sahip === null) {
    // Özerk eyalette milisler savunur
    const milis = e.nufusBin * MILIS_ORANI * (1 - SANS + r.sonraki() * 2 * SANS);
    const saldiri = saldiriGucu(d, o) * (1 - SANS + r.sonraki() * 2 * SANS);
    const kazandi = saldiri > milis;
    const kayip = kazandi ? yuvarla(o.askerBin * Math.min(1, (KAZANAN_KAYBI * milis) / saldiri)) : o.askerBin;
    o.askerBin -= kayip;
    if (o.askerBin <= 0) d.ordular = d.ordular.filter(x => x !== o);
    if (ilgili && milis >= 1) rapor('savas', `${HARITA.eyaletler[eyalet].ad} özerk milisleriyle çarpışma (güç ${yuvarla(saldiri)} / ${yuvarla(milis)}): ${kazandi ? `kazandın, ${bin(kayip)} kayıp` : 'ordun yok oldu'}.`);
    if (!kazandi) return false;
    fethet(d, eyalet, o.sahip, rapor);
    return true;
  }
  if (savunanlar.length) {
    const toplam = savunanlar.reduce((s, x) => s + x.askerBin, 0);
    const sonuc = carpis(d, o, savunanlar, r);
    if (ilgili) {
      const yer = HARITA.eyaletler[eyalet].ad;
      const kazanan = sonuc.saldiranKazandi ? o.sahip : e.sahip;
      rapor('savas', `Çarpışma, ${yer}: ${ad(o.sahip)} ${bin(o.askerBin + (sonuc.saldiranKazandi ? sonuc.kayipBin : 0))} saldırdı (güç ${sonuc.saldiri}), `
        + `${ad(e.sahip)} ${bin(toplam)} savundu (güç ${sonuc.savunma}). Kazanan ${ad(kazanan)}, ${bin(sonuc.kayipBin)} kayıp verdi; kaybedenin ordusu yok oldu.`);
    }
    if (!sonuc.saldiranKazandi) return false;
  }
  fethet(d, eyalet, o.sahip, rapor);
  return true;
}
