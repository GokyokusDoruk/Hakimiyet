/**
 * Gıda ve nüfus (TASARIM v0.5, v0.7): Tarım Arazisi ve Hayvancılık Çiftliği gıda üretir,
 * her 10 milyon kişi tur başına 1 gıda yer. Gıda yeterse nüfus artar, biterse azalır.
 */
import {
  GIDA_TUKETIMI, GIDA_URETIMI, BASLANGIC_GIDA_PAYI, HASTANE_NUFUS_ARTISI, KITLIK_KAYBI_TUR, NUFUS_ARTISI_TUR,
} from '../veri/tablolar';
import type { EyaletDurumu, OyunDurumu } from './durum';
import type { Rastgele } from './rastgele';
import type { TurBaglami } from './tur';
import { etki } from './ekonomi';
import { yuvarla } from './sayi';
import { tek } from './teknoloji';

const ciftlik = (seviye = 0) => (seviye > 0 ? GIDA_URETIMI[seviye - 1] : 0);

/** Eyaletin gıda üretimi = (tarım + hayvancılık) × ülke özelliği × bağlılık. */
export function eyaletGidaUretimi(e: EyaletDurumu, d?: OyunDurumu): number {
  if (e.sahip === null) return 0;
  const teknoloji = d ? 1 + 0.1 * tek(d, e.sahip, 'kaynak/Gıda') + 0.25 * tek(d, e.sahip, 'refah/Yemek Tabletleri') : 1;
  return yuvarla((ciftlik(e.binalar.tarim) + ciftlik(e.binalar.hayvancilik)) * (1 + etki(e.sahip, 'gida') / 100) * teknoloji * (e.baglilik / 100));
}

/** Nüfusun tur başına yediği gıda (bin kişi) */
export const gidaTuketimi = (nufusBin: number): number => yuvarla((nufusBin * GIDA_TUKETIMI.gida) / GIDA_TUKETIMI.kisiBin);

export interface GidaDengesi { uretim: number; tuketim: number; net: number }

/** Ülkenin gıda dengesi. Tüketim ülke nüfusu üzerinden bir kez yuvarlanır. */
export function gidaDengesi(d: OyunDurumu, ulke: string): GidaDengesi {
  let uretim = 0, nufus = 0;
  for (const e of d.eyaletler) {
    if (e.sahip !== ulke) continue;
    uretim += eyaletGidaUretimi(e, d);
    nufus += e.nufusBin;
  }
  const tuketim = gidaTuketimi(nufus);
  return { uretim, tuketim, net: uretim - tuketim };
}

/**
 * Başlangıçta kıtlık olmasın diye (Çin, Hindistan gibi kalabalık ülkeler) çiftlikleri yükseltir:
 * üretim tüketimin BASLANGIC_GIDA_PAYI katına ulaşana kadar, en çok açık veren eyaletin düşük olan çiftliği bir seviye artar.
 */
export function baslangicCiftlikleri(eyaletler: EyaletDurumu[]): void {
  const nufus = eyaletler.reduce((s, e) => s + e.nufusBin, 0);
  const hedef = Math.ceil(gidaTuketimi(nufus) * BASLANGIC_GIDA_PAYI);
  const uretim = () => eyaletler.reduce((s, e) => s + eyaletGidaUretimi(e), 0);
  while (uretim() < hedef) {
    const adaylar = eyaletler.filter(e => (e.binalar.tarim ?? 0) < 10 || (e.binalar.hayvancilik ?? 0) < 10);
    if (!adaylar.length) return;
    const acik = (e: EyaletDurumu) => gidaTuketimi(e.nufusBin) - eyaletGidaUretimi(e);
    const e = adaylar.reduce((a, b) => (acik(b) > acik(a) ? b : a));
    const bina = (e.binalar.tarim ?? 0) <= (e.binalar.hayvancilik ?? 0) && (e.binalar.tarim ?? 0) < 10 ? 'tarim' : 'hayvancilik';
    e.binalar[bina] = (e.binalar[bina] ?? 0) + 1;
  }
}

/** Küsuratı olasılıkla yuvarlar (0,3 → %30 ihtimalle 1); küçük eyaletler de zamanla büyür. */
export function olasilikla(deger: number, r: Rastgele): number {
  const tam = Math.floor(deger);
  return tam + (r.sonraki() < deger - tam ? 1 : 0);
}

/** Eyaletin bir turdaki nüfus artışı (gıda yeterken). */
export function nufusArtisOrani(e: EyaletDurumu, d?: OyunDurumu): number {
  if (e.sahip === null) return NUFUS_ARTISI_TUR;
  const ekipman = d && e.binalar.hastane ? 0.05 * tek(d, e.sahip, 'refah/Hastane Ekipmanı') : 0;
  return NUFUS_ARTISI_TUR * (1 + etki(e.sahip, 'nufusArtisi') / 100) * (e.binalar.hastane ? 1 + HASTANE_NUFUS_ARTISI + ekipman : 1);
}

/** Gelecek turda beklenen nüfus değişimi (bin kişi, beklenen değer). Ekranda gösterilir. */
export function nufusTahmini(d: OyunDurumu, ulke: string): number {
  const g = gidaDengesi(d, ulke);
  const stok = (d.ulkeler[ulke].stok['Gıda'] ?? 0) + g.net;
  const kitlik = stok < 0 && g.tuketim > 0 ? Math.min(1, -stok / g.tuketim) : 0;
  let toplam = 0;
  for (const e of d.eyaletler) {
    if (e.sahip !== ulke) continue;
    toplam += kitlik > 0 ? -e.nufusBin * KITLIK_KAYBI_TUR * kitlik : e.nufusBin * nufusArtisOrani(e, d);
  }
  return yuvarla(toplam);
}

/** Tur aşaması: gıda üretilir ve yenir; yeterse nüfus artar, yetmezse azalır. */
export function gidaAsamasi({ d, r, rapor }: TurBaglami): void {
  for (const u of Object.values(d.ulkeler)) {
    if (!u.hayatta) continue;
    const benim = d.eyaletler.filter(e => e.sahip === u.anahtar);
    if (!benim.length) continue;
    const g = gidaDengesi(d, u.anahtar);
    const stok = (u.stok['Gıda'] ?? 0) + g.net;
    const eksik = Math.max(0, -stok);
    u.stok['Gıda'] = Math.max(0, stok);
    const kitlik = g.tuketim > 0 ? Math.min(1, eksik / g.tuketim) : 0;
    let degisim = 0;
    for (const e of benim) {
      const fark = kitlik > 0
        ? -olasilikla(e.nufusBin * KITLIK_KAYBI_TUR * kitlik, r)
        : olasilikla(e.nufusBin * nufusArtisOrani(e, d), r);
      e.nufusBin = Math.max(0, e.nufusBin + fark);
      degisim += fark;
    }
    if (u.anahtar !== d.oyuncu) continue;
    const bin = (n: number) => `${Math.abs(n).toLocaleString('tr-TR')} bin`;
    rapor('ekonomi', `Gıda ${g.net >= 0 ? '+' : ''}${g.net}: üretim ${g.uretim}, tüketim ${g.tuketim}.`);
    if (kitlik > 0) rapor('uyari', `Kıtlık: gıda ${eksik} eksik kaldı, nüfus ${bin(degisim)} azaldı. Tarım ve hayvancılığı yükselt ya da gıda al.`);
    else if (degisim !== 0) rapor('bilgi', `Nüfus ${degisim > 0 ? 'arttı' : 'azaldı'}: ${degisim > 0 ? '+' : '-'}${bin(degisim)}.`);
  }
}
