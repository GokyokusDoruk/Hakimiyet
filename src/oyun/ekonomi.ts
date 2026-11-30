/**
 * Ekonomi (TASARIM v0.4, v0.5, 11.1): eyalet vergisi, ordu ve bina bakımı,
 * altın açığında kaynakların yok olması. Bütün miktarlar tam sayıdır.
 */
import { HARITA } from '../veri/harita';
import { binaMaliyeti, KAYNAK_DEGERI, ORDU_BAKIMI_BIN, VERGI_SEVIYELERI, YONETIM, type Kaynak } from '../veri/tablolar';
import { OYNANABILIR, type EtkiTuru } from '../veri/ulkeler';
import type { Stok } from '../veri/baslangic';
import type { EyaletDurumu, OyunDurumu } from './durum';
import type { TurBaglami } from './tur';
import { yuvarla } from './sayi';
import { tek } from './teknoloji';

export interface DokumSatiri { ad: string; miktar: number; eyalet?: number; /** Ticaret satırı: altını ticaret aşamasında el değiştirir */ ticaret?: boolean }

export interface EkonomiDokumu {
  gelirler: DokumSatiri[];
  giderler: DokumSatiri[];
  gelir: number;
  gider: number;
  /** Tur başına altın değişimi */
  net: number;
}

/** Ülke özelliğinin yüzde etkisi (oynanabilir olmayan ülkelerde 0). */
export const etki = (ulke: string, tur: EtkiTuru): number => OYNANABILIR[ulke]?.ozellik.etkiler[tur] ?? 0;

/**
 * Eyalet vergisi = nüfus (milyon) × kişi başı vergi × yönetim çarpanı × ülke özelliği × bağlılık.
 * Eyaletin verimi bağlılıkla orantılıdır (TASARIM 4.2).
 */
export function eyaletVergisi(d: OyunDurumu, e: EyaletDurumu): number {
  if (e.sahip === null) return 0;
  const u = d.ulkeler[e.sahip];
  return yuvarla((e.nufusBin / 1000) * VERGI_SEVIYELERI[e.vergi].milyonBasina * YONETIM[u.yonetim].vergi
    * (1 + etki(e.sahip, 'vergi') / 100) * (e.baglilik / 100));
}

/** Eyaletteki binaların tur başı bakımı; karakol ayrı gösterilir. */
export function binaBakimi(e: EyaletDurumu): { karakol: number; diger: number } {
  let karakol = 0, diger = 0;
  for (const [id, seviye] of Object.entries(e.binalar)) {
    if (seviye <= 0) continue;
    const b = binaMaliyeti(seviye).bakim;
    if (id === 'karakol') karakol += b; else diger += b;
  }
  return { karakol, diger };
}

export function orduBakimi(d: OyunDurumu, ulke: string): { askerBin: number; altin: number } {
  const askerBin = d.ordular.filter(o => o.sahip === ulke).reduce((s, o) => s + o.askerBin, 0);
  // Askerî teknoloji her seviyede ordu bakımını %10 azaltır
  return { askerBin, altin: yuvarla(askerBin * ORDU_BAKIMI_BIN * (1 + etki(ulke, 'orduBakim') / 100) * (1 - 0.1 * tek(d, ulke, 'askeri'))) };
}

/** Gelir ve gider dökümü (üst çubuktaki Altın penceresi ve tur hesabı aynı fonksiyonu kullanır). */
export function ekonomiDokumu(d: OyunDurumu, ulke: string): EkonomiDokumu {
  const gelirler: DokumSatiri[] = [];
  let karakol = 0, bina = 0;
  for (const e of d.eyaletler) {
    if (e.sahip !== ulke) continue;
    const v = eyaletVergisi(d, e);
    if (v > 0) gelirler.push({ ad: `${HARITA.eyaletler[e.id].ad} vergisi (${VERGI_SEVIYELERI[e.vergi].ad})`, miktar: v, eyalet: e.id });
    const b = binaBakimi(e);
    karakol += b.karakol;
    bina += b.diger;
  }
  const ordu = orduBakimi(d, ulke);
  const giderler: DokumSatiri[] = [
    { ad: `Ordu bakımı (${ordu.askerBin.toLocaleString('tr-TR')}B asker)`, miktar: ordu.altin },
    { ad: 'Bina bakımı', miktar: bina },
    { ad: 'Karakol bakımı', miktar: karakol },
  ].filter(s => s.miktar > 0);
  for (const a of d.anlasmalar) {
    const ben = a.a === ulke ? 'a' : a.b === ulke ? 'b' : null;
    if (!ben) continue;
    const ortak = HARITA.ulkeler[ben === 'a' ? a.b : a.a].ad;
    const [verdigim, vMiktar, aldigim, aMiktar] = ben === 'a' ? [a.aVerir, a.aMiktar, a.bVerir, a.bMiktar] : [a.bVerir, a.bMiktar, a.aVerir, a.aMiktar];
    if (aldigim === 'Altın') gelirler.push({ ad: `Ticaret: ${ortak} (${vMiktar} ${verdigim})`, miktar: yuvarla(aMiktar * (1 + etki(ulke, 'ticaret') / 100)), ticaret: true });
    if (verdigim === 'Altın') giderler.push({ ad: `Ticaret ödemesi: ${ortak} (${aMiktar} ${aldigim})`, miktar: vMiktar, ticaret: true });
  }
  const gelir = gelirler.reduce((s, x) => s + x.miktar, 0);
  const gider = giderler.reduce((s, x) => s + x.miktar, 0);
  return { gelirler, giderler, gelir, gider, net: gelir - gider };
}

/**
 * Altın eksiye düşünce açık kadar değerdeki kaynaklar yok olur (kimseye gitmez).
 * Toplam değeri en yüksek kaynaktan başlanır; açığı kapatacak kadar birim (yukarı yuvarlanmış) silinir.
 * Stok yerinde değişir; altın 0'a çekilir. Kaynak kalmazsa kalan açık silinir.
 */
export function altinAcigiKapat(stok: Stok): [Exclude<Kaynak, 'Altın'>, number][] {
  let acik = -(stok['Altın'] ?? 0);
  const yokOlan: [Exclude<Kaynak, 'Altın'>, number][] = [];
  if (acik <= 0) return yokOlan;
  stok['Altın'] = 0;
  while (acik > 0) {
    let en: Exclude<Kaynak, 'Altın'> | null = null;
    for (const [k, n] of Object.entries(stok) as [Kaynak, number][]) {
      if (k === 'Altın' || n <= 0) continue;
      if (en === null || n * KAYNAK_DEGERI[k] > (stok[en] ?? 0) * KAYNAK_DEGERI[en]) en = k;
    }
    if (en === null) break;
    const deger = KAYNAK_DEGERI[en];
    const adet = Math.min(stok[en]!, Math.ceil(acik / deger));
    stok[en] = stok[en]! - adet;
    acik -= adet * deger;
    yokOlan.push([en, adet]);
  }
  return yokOlan;
}

/** Oyuncu bir eyaletin vergisini değiştirir. */
export function vergiAyarla(d: OyunDurumu, ulke: string, eyalet: number, seviye: number): void {
  const e = d.eyaletler[eyalet];
  if (!e || e.sahip !== ulke) throw new Error('Bu eyalet senin değil');
  if (!Number.isInteger(seviye) || seviye < 0 || seviye >= VERGI_SEVIYELERI.length) throw new Error(`Geçersiz vergi seviyesi: ${seviye}`);
  e.vergi = seviye;
}

/** Tur aşaması: her yaşayan ülkenin altını gelir − gider kadar değişir. */
export function ekonomiAsamasi({ d, rapor }: TurBaglami): void {
  for (const u of Object.values(d.ulkeler)) {
    if (!u.hayatta) continue;
    const dokum = ekonomiDokumu(d, u.anahtar);
    // Ticaret satırlarının altını ticaret aşamasında el değiştirdi; burada sadece vergi ve bakımlar
    const net = dokum.gelirler.filter(x => !x.ticaret).reduce((t, x) => t + x.miktar, 0) - dokum.giderler.filter(x => !x.ticaret).reduce((t, x) => t + x.miktar, 0);
    u.stok['Altın'] = (u.stok['Altın'] ?? 0) + net;
    const yokOlan = altinAcigiKapat(u.stok);
    if (u.anahtar !== d.oyuncu) continue;
    rapor('ekonomi', `Altın ${dokum.net >= 0 ? '+' : ''}${dokum.net.toLocaleString('tr-TR')}: gelir ${dokum.gelir.toLocaleString('tr-TR')}, gider ${dokum.gider.toLocaleString('tr-TR')}.`);
    if (yokOlan.length) {
      rapor('uyari', `Altın bitti. Açığı kapatmak için kaynaklar yok oldu: ${yokOlan.map(([k, n]) => `${n} ${k}`).join(', ')}.`);
    }
  }
}
