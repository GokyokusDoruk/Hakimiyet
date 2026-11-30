/**
 * Ticaret (TASARIM 8): sadece komşularla (deniz geçişleri dahil; komşuluk toprakla değişir), sabit takas
 * oranları (KAYNAK_DEGERI), tek seferlik ve düzenli anlaşmalar. Savaş başlarsa anlaşmalar biter.
 * Pasif ülkeler ticarete açıktır: verecekleri kaynak stoklarında yetiyorsa ve kendi ihtiyaçları için
 * ayırdıkları yedeğin altına düşmüyorsa kabul ederler. Bot kararları G20'de.
 */
import { HARITA } from '../veri/harita';
import { KAYNAK_DEGERI, type Kaynak } from '../veri/tablolar';
import type { OyunDurumu } from './durum';
import type { TurBaglami } from './tur';
import { etki } from './ekonomi';
import { savasta } from './savas';
import { yuvarla } from './sayi';
import { tutumDegistir } from './bot';

/** Ticareti yapılabilen kaynaklar ve altın karşılığı değerleri (Altın = 1) */
export const TICARET_DEGERI: Record<Kaynak, number> = { ...KAYNAK_DEGERI, 'Altın': 1 };
export const TICARET_KAYNAKLARI = (Object.keys(TICARET_DEGERI) as Kaynak[]).sort((a, b) => TICARET_DEGERI[a] - TICARET_DEGERI[b]);

/** Pasif ülkenin elinde tuttuğu yedek: bunun altına inecek teklifi kabul etmez */
export const YEDEK = { gida: 30, diger: 10, altin: 300 } as const;
const yedek = (k: Kaynak) => (k === 'Altın' ? YEDEK.altin : k === 'Gıda' ? YEDEK.gida : YEDEK.diger);

export interface Anlasma {
  id: number;
  /** Teklifi yapan ülke */
  a: string;
  b: string;
  aVerir: Kaynak;
  aMiktar: number;
  bVerir: Kaynak;
  bMiktar: number;
}

const ebob = (x: number, y: number): number => (y ? ebob(y, x % y) : x);

/** Sabit oran: kac A = kac B (en küçük tam sayılar). Örn. Gıda→Petrol: 10 Gıda = 3 Petrol */
export function takasOrani(ver: Kaynak, al: Kaynak): { ver: number; al: number } {
  const a = TICARET_DEGERI[ver], b = TICARET_DEGERI[al], g = ebob(a, b);
  return { ver: b / g, al: a / g };
}

/** Ülkenin komşu ülkeleri (kara ve deniz), şu anki topraklara göre */
export function komsuUlkeler(d: OyunDurumu, ulke: string): string[] {
  const s = new Set<string>();
  for (const e of d.eyaletler) {
    if (e.sahip !== ulke) continue;
    for (const k of HARITA.komsu[e.id]) {
      const sahip = d.eyaletler[k].sahip;
      if (sahip !== null && sahip !== ulke && d.ulkeler[sahip]?.hayatta) s.add(sahip);
    }
  }
  return [...s].sort((a, b) => HARITA.ulkeler[a].ad.localeCompare(HARITA.ulkeler[b].ad, 'tr'));
}

/** Komşunun verebildikleri (yedeğinin üstünde stoğu olanlar) ve talep ettikleri (hiç ya da çok az olanlar) */
export function talepArz(d: OyunDurumu, ulke: string): { talep: Kaynak[]; arz: Kaynak[] } {
  const stok = d.ulkeler[ulke].stok;
  const arz = TICARET_KAYNAKLARI.filter(k => (stok[k] ?? 0) >= yedek(k) * 2);
  const talep = TICARET_KAYNAKLARI.filter(k => k !== 'Altın' && (stok[k] ?? 0) < yedek(k));
  return { talep, arz };
}

/** Alınan kaynağa ülke özelliği (Ticaret +%) eklenir */
export const ticaretBonusu = (ulke: string, miktar: number): number => yuvarla(miktar * (1 + etki(ulke, 'ticaret') / 100));

export interface Teklif { ortak: string; ver: Kaynak; al: Kaynak; kat: number; duzenli: boolean }

export function teklifMiktari(t: Pick<Teklif, 'ver' | 'al' | 'kat'>): { ver: number; al: number } {
  const o = takasOrani(t.ver, t.al);
  return { ver: o.ver * t.kat, al: o.al * t.kat };
}

/** Teklif kabul edilir mi? Kabul edilmezse nedeni döner. */
export function teklifKontrol(d: OyunDurumu, ulke: string, t: Teklif): string | null {
  if (t.ver === t.al) return 'Aynı kaynak takas edilmez';
  if (!Number.isInteger(t.kat) || t.kat < 1) return 'Geçersiz miktar';
  if (!komsuUlkeler(d, ulke).includes(t.ortak)) return 'Sadece komşularla ticaret yapılır';
  if (savasta(d, ulke, t.ortak)) return 'Savaştaki ülkeyle ticaret yapılmaz';
  const ortak = d.ulkeler[t.ortak];
  if (ortak.rol === 'bot' && ulke === d.oyuncu) {
    if (!ortak.botTipi?.ticaret && t.duzenli) return `${HARITA.ulkeler[t.ortak].ad} düzenli ticaret istemiyor`;
    if (ortak.tutum < (ortak.botTipi?.ticaret ? -40 : -10)) return `${HARITA.ulkeler[t.ortak].ad} sana güvenmiyor (tutum ${ortak.tutum})`;
  }
  const m = teklifMiktari(t);
  if ((d.ulkeler[ulke].stok[t.ver] ?? 0) < m.ver) return `Elinde yeterli ${t.ver} yok`;
  if ((d.ulkeler[t.ortak].stok[t.al] ?? 0) - m.al < yedek(t.al)) return `${HARITA.ulkeler[t.ortak].ad} bu kadar ${t.al} veremez`;
  return null;
}

function takasYap(d: OyunDurumu, a: string, b: string, aVerir: Kaynak, aMiktar: number, bVerir: Kaynak, bMiktar: number): void {
  const sa = d.ulkeler[a].stok, sb = d.ulkeler[b].stok;
  sa[aVerir] = (sa[aVerir] ?? 0) - aMiktar;
  sb[bVerir] = (sb[bVerir] ?? 0) - bMiktar;
  sa[bVerir] = (sa[bVerir] ?? 0) + ticaretBonusu(a, bMiktar);
  sb[aVerir] = (sb[aVerir] ?? 0) + ticaretBonusu(b, aMiktar);
}

/** Teklifi gönderir. Kabul edilirse tek seferlik takas hemen yapılır; düzenli anlaşma her tur yapılır (ilki hemen). */
export function teklifGonder(d: OyunDurumu, ulke: string, t: Teklif): Anlasma | null {
  const neden = teklifKontrol(d, ulke, t);
  if (neden) throw new Error(neden);
  const m = teklifMiktari(t);
  takasYap(d, ulke, t.ortak, t.ver, m.ver, t.al, m.al);
  if (!t.duzenli) return null;
  const anlasma: Anlasma = { id: d.sonrakiAnlasmaId++, a: ulke, b: t.ortak, aVerir: t.ver, aMiktar: m.ver, bVerir: t.al, bMiktar: m.al };
  d.anlasmalar.push(anlasma);
  return anlasma;
}

export function anlasmaIptal(d: OyunDurumu, ulke: string, id: number): void {
  const a = d.anlasmalar.find(x => x.id === id);
  if (!a || (a.a !== ulke && a.b !== ulke)) throw new Error('Böyle bir anlaşman yok');
  d.anlasmalar = d.anlasmalar.filter(x => x !== a);
}

/** İki ülke arasındaki bütün anlaşmalar biter (savaş başlayınca) */
export function anlasmalariBitir(d: OyunDurumu, x: string, y: string): void {
  d.anlasmalar = d.anlasmalar.filter(a => !((a.a === x && a.b === y) || (a.a === y && a.b === x)));
}

/** Ülkenin düzenli anlaşmalarından tur başına net kaynak değişimi (bonus dahil) */
export function anlasmaDegisimi(d: OyunDurumu, ulke: string): Partial<Record<Kaynak, number>> {
  const f: Partial<Record<Kaynak, number>> = {};
  const ekle = (k: Kaynak, n: number) => { f[k] = (f[k] ?? 0) + n; };
  for (const a of d.anlasmalar) {
    if (a.a === ulke) { ekle(a.aVerir, -a.aMiktar); ekle(a.bVerir, ticaretBonusu(ulke, a.bMiktar)); }
    if (a.b === ulke) { ekle(a.bVerir, -a.bMiktar); ekle(a.aVerir, ticaretBonusu(ulke, a.aMiktar)); }
  }
  return f;
}

/** Tur aşaması (Ticaret teslimatları): düzenli anlaşmalar yapılır. Komşuluk ya da barış biterse anlaşma biter. */
export function ticaretAsamasi({ d, rapor }: TurBaglami): void {
  for (const a of [...d.anlasmalar]) {
    const oyuncu = a.a === d.oyuncu || a.b === d.oyuncu;
    const ortak = HARITA.ulkeler[a.a === d.oyuncu ? a.b : a.a].ad;
    const bitti = !d.ulkeler[a.a].hayatta || !d.ulkeler[a.b].hayatta || savasta(d, a.a, a.b) || !komsuUlkeler(d, a.a).includes(a.b);
    if (bitti) {
      d.anlasmalar = d.anlasmalar.filter(x => x !== a);
      if (oyuncu) rapor('uyari', `${ortak} ile düzenli anlaşma bitti (savaş ya da komşuluk sona erdi).`);
      continue;
    }
    const sa = d.ulkeler[a.a].stok, sb = d.ulkeler[a.b].stok;
    if ((sa[a.aVerir] ?? 0) < a.aMiktar || (sb[a.bVerir] ?? 0) < a.bMiktar) {
      if (oyuncu) rapor('uyari', `${ortak} ile anlaşma bu tur yapılamadı: stok yetmedi.`);
      continue;
    }
    takasYap(d, a.a, a.b, a.aVerir, a.aMiktar, a.bVerir, a.bMiktar);
    // Oyuncuyla süren ticaret botun tutumunu yavaşça iyileştirir
    if (a.a === d.oyuncu) tutumDegistir(d, a.b, 1);
    if (a.b === d.oyuncu) tutumDegistir(d, a.a, 1);
  }
}
