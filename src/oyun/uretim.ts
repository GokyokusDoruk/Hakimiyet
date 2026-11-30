/**
 * Kaynak üretimi (TASARIM v0.5, v0.6): eyaletteki her doğal kaynak madensiz 1 verir, maden bunu artırır.
 * Fabrika ve atölyeler stoktaki hammaddeyi işler; enerjisiz eyalette 2 turda bir çalışır.
 * Gıda (G9) ve enerji (G10) burada değil.
 */
import { HARITA, type DogalKaynak } from '../veri/harita';
import { BINALAR, MADEN_BINASI, MADEN_URETIMI, MADENSIZ_URETIM, type Kaynak } from '../veri/tablolar';
import type { EtkiTuru } from '../veri/ulkeler';
import type { Stok } from '../veri/baslangic';
import type { EyaletDurumu, OyunDurumu } from './durum';
import type { TurBaglami } from './tur';
import { etki } from './ekonomi';
import { gidaDengesi } from './gida';
import { anlasmaDegisimi } from './ticaret';
import { sanayiEtkisi, tek } from './teknoloji';
import { enerjiPlanla } from './enerji';
import { askereAlmaTahmini, orduPetrolIhtiyaci } from './ordu';
import { yuvarla } from './sayi';

/** Hangi kaynağı hangi ülke özelliği artırır */
export const KAYNAK_ETKISI: Record<DogalKaynak, EtkiTuru> = {
  'İnşaat Malzemeleri': 'insaat', 'Demir': 'demir', 'Petrol': 'petrol', 'Doğalgaz': 'dogalgaz', 'Uranyum': 'uranyum',
  'Platin': 'degerliMaden', 'Zümrüt': 'degerliMaden', 'Elmas': 'degerliMaden', 'Nadir Element': 'nadirElement',
};

const ISLEME_BINALARI = BINALAR.filter(b => b.tur === 'isleme');

/** Eyaletin tur başına doğal kaynak üretimi: (1 + maden) × ülke özelliği × bağlılık. */
export function eyaletUretimi(e: EyaletDurumu, d?: OyunDurumu): [DogalKaynak, number][] {
  if (e.sahip === null) return [];
  const sahip = e.sahip;
  return HARITA.eyaletler[e.id].kaynaklar.map(k => {
    const seviye = e.binalar[MADEN_BINASI[k]] ?? 0;
    const temel = MADENSIZ_URETIM + (seviye > 0 ? MADEN_URETIMI[seviye - 1] : 0);
    // Kaynak alt dalı her seviyede +%10; Sanayi demiri ayrıca +%10
    const teknoloji = d ? 1 + 0.1 * tek(d, sahip, `kaynak/${k}`) + (k === 'Demir' ? 0.1 * sanayiEtkisi(d, sahip) : 0) : 1;
    return [k, yuvarla(temel * (1 + etki(sahip, KAYNAK_ETKISI[k]) / 100) * teknoloji * (e.baglilik / 100))];
  });
}

export interface IslemeSonucu { eyalet: number; bina: string; hammadde: Kaynak; urun: Kaynak; adet: number }

/**
 * Fabrikalar seviye başına 1 hammadde → 1 ürün. Enerjisiz eyalette sadece çift turlarda çalışır.
 * Hammadde ülke stoğundan, eyalet sırasıyla, yettiği kadar harcanır. Stok yerinde değişir.
 */
export function isle(d: OyunDurumu, ulke: string, stok: Stok, tur: number): IslemeSonucu[] {
  const sonuc: IslemeSonucu[] = [];
  for (const e of d.eyaletler) {
    if (e.sahip !== ulke || (!e.enerjili && tur % 2 !== 0)) continue;
    for (const b of ISLEME_BINALARI) {
      const seviye = e.binalar[b.id] ?? 0;
      if (seviye <= 0) continue;
      const adet = Math.min(seviye, stok[b.hammadde!] ?? 0);
      if (adet <= 0) continue;
      stok[b.hammadde!] = stok[b.hammadde!]! - adet;
      const urun = yuvarla(adet * (1 + 0.1 * sanayiEtkisi(d, ulke))); // Sanayi: fabrika verimi +%10
      stok[b.urun!] = (stok[b.urun!] ?? 0) + urun;
      sonuc.push({ eyalet: e.id, bina: b.id, hammadde: b.hammadde!, urun: b.urun!, adet: urun });
    }
  }
  return sonuc;
}

/** Doğal üretimi stoğa ekler; ne kadar eklendiğini döner. */
function uret(d: OyunDurumu, ulke: string, stok: Stok): Partial<Record<Kaynak, number>> {
  const eklenen: Partial<Record<Kaynak, number>> = {};
  for (const e of d.eyaletler) {
    if (e.sahip !== ulke) continue;
    for (const [k, n] of eyaletUretimi(e, d)) {
      if (n <= 0) continue;
      stok[k] = (stok[k] ?? 0) + n;
      eklenen[k] = (eklenen[k] ?? 0) + n;
    }
  }
  return eklenen;
}

/** Gelecek turda stokların enerji yakıtı, üretim ve gıda tüketiminden ne kadar değişeceği (ekranda "+3/tur" için). Durumu değiştirmez. */
export function uretimDegisimi(d: OyunDurumu, ulke = d.oyuncu): Partial<Record<Kaynak, number>> {
  const once = { ...d.ulkeler[ulke].stok };
  const stok = { ...once };
  for (const [k, n] of Object.entries(anlasmaDegisimi(d, ulke)) as [Kaynak, number][]) if (k !== 'Altın') stok[k] = (stok[k] ?? 0) + n;
  stok['Petrol'] = Math.max(0, (stok['Petrol'] ?? 0) - orduPetrolIhtiyaci(d, ulke));
  for (const k of enerjiPlanla(d, ulke, stok).kaynaklar) if (k.yakit && k.yakilan) stok[k.yakit] = (stok[k.yakit] ?? 0) - k.yakilan;
  uret(d, ulke, stok);
  isle(d, ulke, stok, d.tur + 1);
  stok['Gıda'] = Math.max(0, (stok['Gıda'] ?? 0) + gidaDengesi(d, ulke).net);
  stok['Demir'] = (stok['Demir'] ?? 0) - askereAlmaTahmini({ ...d, ulkeler: { ...d.ulkeler, [ulke]: { ...d.ulkeler[ulke], stok } } }, ulke).demir;
  const fark: Partial<Record<Kaynak, number>> = {};
  for (const k of new Set([...Object.keys(once), ...Object.keys(stok)]) as Set<Kaynak>) {
    const f = (stok[k] ?? 0) - (once[k] ?? 0);
    if (f !== 0) fark[k] = f;
  }
  return fark;
}

/** Tur aşaması: bütün yaşayan ülkelerde doğal üretim, sonra işleme. */
export function uretimAsamasi({ d, rapor }: TurBaglami): void {
  for (const u of Object.values(d.ulkeler)) {
    if (!u.hayatta) continue;
    const eklenen = uret(d, u.anahtar, u.stok);
    const islenen = isle(d, u.anahtar, u.stok, d.tur);
    if (u.anahtar !== d.oyuncu) continue;
    const satirlar = (Object.entries(eklenen) as [Kaynak, number][]).map(([k, n]) => `${k} +${n}`);
    const urunler = new Map<Kaynak, number>();
    for (const i of islenen) urunler.set(i.urun, (urunler.get(i.urun) ?? 0) + i.adet);
    satirlar.push(...[...urunler].map(([k, n]) => `${k} +${n}`));
    if (satirlar.length) rapor('ekonomi', `Üretim: ${satirlar.join(', ')}.`);
  }
}
