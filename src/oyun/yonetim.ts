/**
 * Yönetim şekli (TASARIM v0.5): her ülke Nötr başlar, istediği zaman Demokrasi ya da Otoriter'e geçebilir;
 * geçtikten sonra 10 tur değiştiremez. Etkiler (vergi, askere alma, mutluluk) ilgili kurallarda YONETIM
 * tablosundan okunur; araştırma yuvası G15'te.
 */
import { YONETIM, YONETIM_KILIDI_TUR, type YonetimSekli } from '../veri/tablolar';
import type { OyunDurumu } from './durum';

export const YONETIM_SEKILLERI = Object.keys(YONETIM) as YonetimSekli[];

/** Yönetim şeklinin değiştirilebilmesine kalan tur (0 = değiştirilebilir) */
export function yonetimKilidi(d: OyunDurumu, ulke: string): number {
  return Math.max(0, d.ulkeler[ulke].yonetimKilidiBitis - d.tur);
}

export function yonetimDegistir(d: OyunDurumu, ulke: string, yeni: YonetimSekli): void {
  const u = d.ulkeler[ulke];
  if (!(yeni in YONETIM)) throw new Error(`Geçersiz yönetim şekli: ${yeni}`);
  if (u.yonetim === yeni) throw new Error(`Zaten ${yeni}`);
  const kalan = yonetimKilidi(d, ulke);
  if (kalan > 0) throw new Error(`Yönetim şekli ${kalan} tur sonra değiştirilebilir`);
  u.yonetim = yeni;
  u.yonetimKilidiBitis = d.tur + YONETIM_KILIDI_TUR;
}

/** Ekranda gösterilecek etkiler */
export function yonetimEtkileri(sekil: YonetimSekli): string[] {
  const y = YONETIM[sekil];
  const yuzde = (c: number) => (c === 1 ? null : `${c > 1 ? '+' : '-'}%${Math.round(Math.abs(c - 1) * 100)}`);
  return [
    yuzde(y.vergi) && `Vergi ${yuzde(y.vergi)}`,
    yuzde(y.askereAlma) && `Askere alma ×${String(y.askereAlma).replace('.', ',')}`,
    y.mutluluk && `Mutluluk ${y.mutluluk > 0 ? '+' : ''}${y.mutluluk}`,
    y.arastirmaYuvasi && `+${y.arastirmaYuvasi} araştırma yuvası`,
  ].filter((x): x is string => Boolean(x));
}
