/**
 * Bot yapay zekâsı (TASARIM 13, denge önerisi): en fazla 10 bot, 6 tip (savaş eğilimi × ticaret eğilimi),
 * pasif ülkeler, dünya gerginliği, lidere tepki. Botlar her turun başında emir verir; kararlar
 * basit kurallardır ve oyunun rastgele üreteciyle tekrarlanabilir.
 */
import { HARITA } from '../veri/harita';
import { OYNANABILIR } from '../veri/ulkeler';
import { EN_KUCUK_ORDU_BIN, TEKNOLOJI } from '../veri/tablolar';
import type { EyaletDurumu, OyunDurumu, Ordu } from './durum';
import type { Rastgele } from './rastgele';
import type { TurBaglami } from './tur';
import { enerjiPlanla } from './enerji';
import { ekonomiDokumu } from './ekonomi';
import { gidaDengesi } from './gida';
import { insaatEkle, insaatSecenekleri } from './insaat';
import { gorevBaslat, ajanYuvasi } from './istihbarat';
import { orduBol, yuruyusEmri } from './ordu';
import { bahaneKalan, bahaneUret, saldiriGucu, savasAc, savasta, savunmaGucu } from './savas';
import { sinirla } from './sayi';
import { arastirmaEkle, dalBilgisi, nadirGerekir, tek } from './teknoloji';
import { isyanRiski } from './toplum';
import { komsuUlkeler, teklifGonder, teklifKontrol } from './ticaret';

export type SavasEgilimi = 'Saldırgan' | 'Dengeli' | 'Savunmacı';
export interface BotTipi { savas: SavasEgilimi; ticaret: boolean }

export const EN_FAZLA_BOT = 10;
/** Botların seçimi: oyuncuya en yakın 6 ülke + en kalabalık 4 ülke */
export const YAKIN_BOT = 6;

export const botTipiAdi = (t: BotTipi) => `${t.savas}, ${t.ticaret ? 'ticaret seven' : 'ticaret istemeyen'}`;

/** Lider: dünya eyaletlerinin bu payını geçen ülkeye botlar yönelir */
export const LIDER_PAYI = 0.25;

/** Her tur savaş açma ihtimali (gerginlik %100'de) */
const SAVAS_ISTEGI: Record<SavasEgilimi, number> = { 'Saldırgan': 0.08, 'Dengeli': 0.035, 'Savunmacı': 0.005 };
/** Saldırmak için gereken güç üstünlüğü */
const USTUNLUK: Record<SavasEgilimi, number> = { 'Saldırgan': 1.3, 'Dengeli': 1.6, 'Savunmacı': 2.5 };
/** Barışta askere alma seviyesi; savaşta bir üstü */
const ASKERE_ALMA: Record<SavasEgilimi, number> = { 'Saldırgan': 2, 'Dengeli': 1, 'Savunmacı': 2 };
const ARASTIRMA: Record<SavasEgilimi, string[]> = {
  'Saldırgan': ['askeri', 'sanayi', 'kaynak/Demir', 'kaynak/Petrol', 'egitim'],
  'Dengeli': ['egitim', 'kaynak/Gıda', 'sanayi', 'askeri', 'refah/Yemek Tabletleri', 'icGuvenlik'],
  'Savunmacı': ['icGuvenlik', 'askeri', 'egitim', 'refah/Hastane Ekipmanı', 'kaynak/İnşaat Malzemeleri'],
};

// ---------- Kurulum ----------

/** Botları seçer: oyuncuya başkent mesafesiyle en yakın oynanabilir ülkeler, sonra en kalabalıklar. */
export function botSec(oyuncu: string, sayi: number): string[] {
  const merkez = (u: string) => {
    const e = HARITA.eyaletler.find(x => x.ulke === u && x.ad === OYNANABILIR[u]?.baskent.ad) ?? HARITA.eyaletler.find(x => x.ulke === u)!;
    return [e.x, e.y];
  };
  const [ox, oy] = merkez(oyuncu);
  const adaylar = Object.keys(OYNANABILIR).filter(u => u !== oyuncu);
  const yakin = [...adaylar].sort((a, b) => {
    const [ax, ay] = merkez(a), [bx, by] = merkez(b);
    return Math.hypot(ax - ox, ay - oy) - Math.hypot(bx - ox, by - oy);
  }).slice(0, Math.min(YAKIN_BOT, sayi));
  const buyuk = adaylar.filter(u => !yakin.includes(u)).sort((a, b) => OYNANABILIR[b].nufusBin - OYNANABILIR[a].nufusBin);
  return [...yakin, ...buyuk].slice(0, Math.min(sayi, EN_FAZLA_BOT));
}

/** 6 tip sırayla dağıtılır (karıştırılarak), böylece her oyunda çeşit olur. */
export function botTipleri(botlar: string[], r: Rastgele): Record<string, BotTipi> {
  const tipler: BotTipi[] = (['Saldırgan', 'Dengeli', 'Savunmacı'] as const).flatMap(s => [{ savas: s, ticaret: true }, { savas: s, ticaret: false }]);
  for (let i = tipler.length - 1; i > 0; i--) { const j = r.tamSayi(0, i); [tipler[i], tipler[j]] = [tipler[j], tipler[i]]; }
  return Object.fromEntries(botlar.map((b, i) => [b, tipler[i % tipler.length]]));
}

// ---------- Dünya ----------

/** Dünya gerginliği %0–100: ilk 30 tur sakin, 90. tura kadar artar; atom bombası gibi olaylar ekler. */
export function dunyaGerginligi(d: OyunDurumu): number {
  return Math.round(sinirla(((d.tur - 30) / 60) * 100 + d.gerginlikEk, 0, 100));
}

/** Dünya eyaletlerinin %25'inden fazlasına sahip ülke (yoksa null) */
export function lider(d: OyunDurumu): string | null {
  const sayac = new Map<string, number>();
  for (const e of d.eyaletler) if (e.sahip) sayac.set(e.sahip, (sayac.get(e.sahip) ?? 0) + 1);
  let en: string | null = null, n = 0;
  for (const [u, k] of sayac) if (k > n) { en = u; n = k; }
  return en && n / d.eyaletler.length > LIDER_PAYI ? en : null;
}

const orduToplami = (d: OyunDurumu, u: string) => d.ordular.filter(o => o.sahip === u).reduce((s, o) => s + o.askerBin, 0);

/** Botun oyuncuya tutumunu değiştirir (−100…100) */
export function tutumDegistir(d: OyunDurumu, bot: string, fark: number): void {
  const u = d.ulkeler[bot];
  if (u?.rol === 'bot') u.tutum = sinirla(u.tutum + fark, -100, 100);
}

/** Oyuncunun bir eylemine bütün botların tepkisi */
export function botlarTepki(d: OyunDurumu, fark: number, hedef?: string, hedefFarki = 0): void {
  for (const u of Object.values(d.ulkeler)) if (u.rol === 'bot') tutumDegistir(d, u.anahtar, u.anahtar === hedef ? hedefFarki : fark);
}

// ---------- Kararlar ----------

function ekonomi(d: OyunDurumu, bot: string): void {
  const u = d.ulkeler[bot], tip = u.botTipi!;
  const benim = d.eyaletler.filter(e => e.sahip === bot);
  const altin = u.stok['Altın'] ?? 0;
  // Bakımı karşılayamayan bot asker almaz (G25: büyük ülkeler ordu bakımından batıyordu)
  const net = ekonomiDokumu(d, bot).net;
  const askerAlabilir = net > 0 || altin > 2000;
  for (const e of benim) {
    e.enerjiAcik = true;
    const risk = isyanRiski(d, e);
    e.vergi = risk >= 40 ? 1 : altin < 300 ? 3 : altin > 5000 ? 1 : 2;
    if (e.cekirdek !== bot) e.politika = risk >= 35 ? 'baski' : 'hosgoru';
    e.askereAlma = askerAlabilir ? Math.min(4, ASKERE_ALMA[tip.savas] + (u.savaslar.length ? 1 : 0)) : 0;
  }
  // Tur başına bir inşaat kararı
  const ekle = (eyalet: EyaletDurumu | undefined, bina: string) => {
    if (!eyalet || eyalet.insaatSirasi.length) return false;
    const s = insaatSecenekleri(d, bot, eyalet.id).find(x => x.bina.id === bina);
    if (!s || s.engel) return false;
    insaatEkle(d, bot, eyalet.id, bina);
    return true;
  };
  const kalabalik = [...benim].sort((a, b) => b.nufusBin - a.nufusBin);
  const baskent = d.eyaletler[u.baskent];
  const enerji = enerjiPlanla(d, bot);
  if (gidaDengesi(d, bot).net < 3 && kalabalik.some(e => ekle(e, (e.binalar.tarim ?? 0) <= (e.binalar.hayvancilik ?? 0) ? 'tarim' : 'hayvancilik'))) return;
  // Enerji payı bırakılır: yeni binalar ihtiyacı artırmadan önce (G25: enerji açığı çok sıktı)
  if (enerji.kapasite < enerji.ihtiyac + 4 && benim.some(e => ekle(e, (e.binalar.ruzgar ?? 0) < 5 ? 'ruzgar' : 'baraj'))) return;
  if (tip.savas === 'Savunmacı' && !baskent.binalar.kale && ekle(baskent, 'kale')) return;
  if (benim.some(e => isyanRiski(d, e) >= 30 && ekle(e, 'karakol'))) return;
  for (const e of kalabalik) {
    for (const k of HARITA.eyaletler[e.id].kaynaklar) {
      const maden = insaatSecenekleri(d, bot, e.id).find(s => s.bina.gerekenKaynak === k && s.bina.tur === 'maden');
      if (maden && maden.seviye <= 3 && ekle(e, maden.bina.id)) return;
    }
  }
  if (!benim.some(e => e.binalar.egitim) && ekle(baskent, 'egitim')) return;
  ekle(kalabalik.find(e => !e.binalar.hastane), 'hastane');
}

function arastirma(d: OyunDurumu, bot: string): void {
  const u = d.ulkeler[bot];
  if (u.arastirmaSirasi.length >= 2) return;
  for (const k of [...ARASTIRMA[u.botTipi!.savas], ...TEKNOLOJI.map(t => t.id).filter(t => t !== 'kaynak' && t !== 'refah')]) {
    const sv = tek(d, bot, k) + u.arastirmaSirasi.filter(x => x === k).length + 1;
    if (sv > dalBilgisi(k).dal.enYuksekSeviye) continue;
    if (nadirGerekir(sv) > (u.stok['Nadir Element'] ?? 0)) continue;
    arastirmaEkle(d, bot, k);
    if (u.arastirmaSirasi.length >= 2) return;
  }
}

function ticaret(d: OyunDurumu, bot: string): void {
  const u = d.ulkeler[bot];
  // Kıtlık yaklaşıyorsa komşudan altınla gıda alır
  const g = gidaDengesi(d, bot);
  if (g.net >= 0 || (u.stok['Gıda'] ?? 0) > 20) return;
  for (const k of komsuUlkeler(d, bot)) {
    if (d.ulkeler[k].rol === 'oyuncu') continue;
    for (let kat = 10; kat >= 1; kat = Math.floor(kat / 2)) {
      const t = { ortak: k, ver: 'Altın' as const, al: 'Gıda' as const, kat, duzenli: false };
      if (!teklifKontrol(d, bot, t)) { teklifGonder(d, bot, t); return; }
    }
  }
}

function casusluk(d: OyunDurumu, bot: string): void {
  const u = d.ulkeler[bot];
  if (d.gorevler.some(g => g.sahip === bot) || ajanYuvasi(d, bot) < 1 || d.eyaletler[u.baskent].sahip !== bot) return;
  gorevBaslat(d, bot, 'koruma', u.baskent);
}

/** Savaş açma: lider varsa ona sınırı olanlar yönelir; yoksa gerginliğe ve tipe göre en zayıf komşuya. */
function savasKarari(d: OyunDurumu, bot: string, r: Rastgele, rapor: TurBaglami['rapor']): void {
  const u = d.ulkeler[bot], tip = u.botTipi!;
  const komsular = komsuUlkeler(d, bot);
  const ilan = (hedef: string) => {
    const kalan = bahaneKalan(d, bot, hedef);
    if (kalan === null) {
      bahaneUret(d, bot, hedef);
      if (hedef === d.oyuncu) rapor('uyari', `${HARITA.ulkeler[bot].ad} sana karşı savaş bahanesi hazırlıyor.`);
    } else if (kalan === 0) {
      savasAc(d, bot, hedef, false);
      if (hedef === d.oyuncu) rapor('savas', `${HARITA.ulkeler[bot].ad} sana savaş ilan etti!`);
    }
  };
  // Hazırlanmış bahaneler tamamlanır
  for (const h of Object.keys(u.bahaneler)) if (bahaneKalan(d, bot, h) === 0 && d.ulkeler[h]?.hayatta && komsular.includes(h)) { ilan(h); return; }

  const l = lider(d);
  if (l && l !== bot) {
    if (komsular.includes(l) && !savasta(d, bot, l)) ilan(l);
    return; // lider varken başka savaş açılmaz
  }
  if (u.savaslar.length || !r.olur(SAVAS_ISTEGI[tip.savas] * (dunyaGerginligi(d) / 100))) return;
  const benim = orduToplami(d, bot);
  const hedefler = komsular.filter(k => !savasta(d, bot, k) && benim > USTUNLUK[tip.savas] * orduToplami(d, k))
    .sort((a, b) => orduToplami(d, a) - orduToplami(d, b));
  // Botlar oyuncuya tutumları kötüyse daha kolay saldırır
  const hedef = hedefler.find(k => k !== d.oyuncu || u.tutum < 0) ?? hedefler[0];
  if (hedef && bahaneKalan(d, bot, hedef) === null) ilan(hedef);
}

/** Ordu: savaşta en uygun düşman eyaletine saldırır; barışta yakındaki özerk eyaletleri geri alır. */
function orduKarari(d: OyunDurumu, bot: string): void {
  const u = d.ulkeler[bot], tip = u.botTipi!;
  const hedefler = new Set<number>();
  for (const e of d.eyaletler) {
    if (e.sahip !== bot) continue;
    for (const k of HARITA.komsu[e.id]) {
      const s = d.eyaletler[k].sahip;
      if (s === null ? tip.savas !== 'Savunmacı' : savasta(d, bot, s)) hedefler.add(k);
    }
  }
  if (!hedefler.size) return;
  const ordular = d.ordular.filter(o => o.sahip === bot && !o.rota?.length && o.askerBin >= EN_KUCUK_ORDU_BIN * 2)
    .sort((a, b) => b.askerBin - a.askerBin);
  for (const o of ordular) {
    let saldiran: Ordu = o;
    // Başkentteki tek ordu yarısını bırakır
    if (o.eyalet === u.baskent && d.ordular.filter(x => x.sahip === bot).length === 1) {
      if (o.askerBin < 4 * EN_KUCUK_ORDU_BIN) continue;
      saldiran = orduBol(d, bot, o.id, Math.floor(o.askerBin / 2));
    }
    let en: number | null = null, enOran = USTUNLUK[tip.savas] * 0.8;
    for (const h of hedefler) {
      const e = d.eyaletler[h];
      const savunma = e.sahip === null ? e.nufusBin * 0.003 : d.ordular.filter(x => x.eyalet === h && x.sahip === e.sahip).reduce((s, x) => s + savunmaGucu(d, x), 0);
      const baskentBonus = e.sahip && d.ulkeler[e.sahip].baskent === h ? 1.5 : 1;
      const oran = (saldiriGucu(d, saldiran) / Math.max(1, savunma)) * baskentBonus;
      if (oran > enOran) { en = h; enOran = oran; }
    }
    if (en === null) continue;
    try { yuruyusEmri(d, bot, saldiran.id, en); hedefler.delete(en); } catch { /* yol yoksa bekler */ }
  }
}

/** Tur aşaması (Bot emirleri): her bot ekonomi, araştırma, ticaret, casusluk, savaş ve ordu kararı verir. */
export function botAsamasi({ d, r, rapor }: TurBaglami): void {
  for (const u of Object.values(d.ulkeler)) {
    if (u.rol !== 'bot' || !u.hayatta) continue;
    const bot = u.anahtar;
    try {
      ekonomi(d, bot);
      arastirma(d, bot);
      ticaret(d, bot);
      casusluk(d, bot);
      savasKarari(d, bot, r, rapor);
      orduKarari(d, bot);
    } catch (hata) {
      // Bir botun hatası oyunu durdurmasın; geliştirirken görünür olsun
      console.warn(`Bot ${bot}:`, hata);
    }
  }
}
