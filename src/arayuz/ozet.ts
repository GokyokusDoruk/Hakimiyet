/**
 * Ekranlarda gösterilen özet bilgiler: üst çubuk, ülke sayfası, eyalet paneli. Saf; test edilir.
 */
import { HARITA } from '../veri/harita';
import { BINA, KAYNAK_DEGERI, OYUN_SURELERI, type Kaynak } from '../veri/tablolar';
import { ekonomiDokumu } from '../oyun/ekonomi';
import { ortalamaBaglilik } from '../oyun/sonuc';
import { enerjiPlanla } from '../oyun/enerji';
import type { EyaletDurumu, OyunDurumu, RaporSatiri } from '../oyun/durum';

/** Tam sayı, Türkçe binlik ayırıcıyla: 1.240 */
export const sayi = (n: number): string => Math.round(n).toLocaleString('tr-TR');

/** Bin kişiyi milyon olarak yazar: 64000 → "64", 1250 → "1,3" */
export const milyon = (bin: number): string => (bin / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 });

export interface UlkeOzeti {
  altin: number;
  /** Tur başına altın değişimi */
  altinDegisimi: number;
  nufusBin: number;
  orduBin: number;
  eyaletSayisi: number;
  enerjiliEyalet: number;
  /** Enerjisi açık eyaletlerin ihtiyacı ve bunun karşılanan kısmı */
  enerjiIhtiyaci: number;
  enerjiKarsilanan: number;
  /** Dünya eyaletlerindeki payı, % (tam sayı) */
  dunyaPayi: number;
  /** Kazanmak için gereken pay, % */
  hedefPay: number;
  /** Ortalama bağlılık, % (eyaletlerin ortalaması; kazanma şartı da bunu kullanır) */
  ortalamaBaglilik: number;
  hedefBaglilik: number;
}

export function ulkeOzeti(d: OyunDurumu, ulke = d.oyuncu): UlkeOzeti {
  const benim = d.eyaletler.filter(e => e.sahip === ulke);
  const nufusBin = benim.reduce((s, e) => s + e.nufusBin, 0);
  const sure = OYUN_SURELERI[d.sure];
  return {
    altin: d.ulkeler[ulke].stok['Altın'] ?? 0,
    altinDegisimi: ekonomiDokumu(d, ulke).net,
    nufusBin,
    orduBin: d.ordular.filter(o => o.sahip === ulke).reduce((s, o) => s + o.askerBin, 0),
    eyaletSayisi: benim.length,
    enerjiliEyalet: benim.filter(e => e.enerjili).length,
    ...(p => ({ enerjiIhtiyaci: p.ihtiyac, enerjiKarsilanan: p.karsilanan }))(enerjiPlanla(d, ulke)),
    dunyaPayi: Math.round((benim.length / d.eyaletler.length) * 100),
    hedefPay: Math.round(sure.eyaletOrani * 100),
    ortalamaBaglilik: ortalamaBaglilik(d, ulke),
    hedefBaglilik: sure.bagliligi,
  };
}

/** Altın dışındaki stoklar, değerliden ucuza; sıfır olanlar atlanır. */
export function stokSatirlari(d: OyunDurumu, ulke = d.oyuncu): [Exclude<Kaynak, 'Altın'>, number][] {
  return (Object.entries(d.ulkeler[ulke].stok) as [Kaynak, number][])
    .filter((s): s is [Exclude<Kaynak, 'Altın'>, number] => s[0] !== 'Altın' && s[1] > 0)
    .sort((a, b) => KAYNAK_DEGERI[b[0]] - KAYNAK_DEGERI[a[0]]);
}

/** Eyalet herhangi bir ülkenin başkenti mi? Başkentse ülke anahtarı. */
export function baskentiOlan(d: OyunDurumu, id: number): string | null {
  for (const u of Object.values(d.ulkeler)) if (u.hayatta && u.baskent === id) return u.anahtar;
  return null;
}

/** Eyaletteki binalar "Tarım Sv 1" biçiminde, adına göre. */
export function binaListesi(e: EyaletDurumu): { ad: string; seviye: number; tekSeviye: boolean }[] {
  return Object.entries(e.binalar)
    .filter(([, sv]) => sv > 0)
    .map(([id, seviye]) => ({ ad: BINA[id]?.ad ?? id, seviye, tekSeviye: (BINA[id]?.enYuksekSeviye ?? 1) === 1 }))
    .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
}

/** Eyaletteki ordular (sahibine göre toplam, bin asker). */
export function eyaletOrdusu(d: OyunDurumu, id: number): { sahip: string; askerBin: number }[] {
  const toplam = new Map<string, number>();
  for (const o of d.ordular) if (o.eyalet === id) toplam.set(o.sahip, (toplam.get(o.sahip) ?? 0) + o.askerBin);
  return [...toplam].map(([sahip, askerBin]) => ({ sahip, askerBin }));
}

export const ulkeAdi = (anahtar: string | null): string => (anahtar === null ? 'Özerk bölge' : HARITA.ulkeler[anahtar]?.ad ?? anahtar);

export const RAPOR_RENGI: Record<RaporSatiri['tip'], string> = {
  bilgi: '#8a96ad', ekonomi: '#d9b25f', uyari: '#e2b93b', savas: '#e0554d',
};
