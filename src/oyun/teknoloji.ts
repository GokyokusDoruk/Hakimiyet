/**
 * Teknoloji (TASARIM 9, v0.5): dallar ve alt dallar, araştırma yuvaları, araştırma sırası,
 * 4. ve 5. seviyelerde nadir element şartı. Teknoloji anahtarı: dal id'si ya da "dal/alt dal".
 */
import {
  NADIR_ELEMENT_GEREKSINIMI, TEKNOLOJI, TEMEL_ARASTIRMA_YUVASI, YONETIM, type TeknolojiDali,
} from '../veri/tablolar';
import type { OyunDurumu } from './durum';
import type { TurBaglami } from './tur';
import { etki } from './ekonomi';

const DAL = Object.fromEntries(TEKNOLOJI.map(t => [t.id, t])) as Record<string, TeknolojiDali>;

/** Araştırılabilir bütün anahtarlar (alt dalı olan dalların kendisi araştırılmaz) */
export const TEKNOLOJI_ANAHTARLARI: string[] = TEKNOLOJI.flatMap(t => (t.altDallar ? t.altDallar.map(a => `${t.id}/${a}`) : [t.id]));

export function dalBilgisi(anahtar: string): { dal: TeknolojiDali; altDal?: string; ad: string } {
  const [id, altDal] = anahtar.split('/');
  const dal = DAL[id];
  if (!dal || (dal.altDallar ? !altDal || !dal.altDallar.includes(altDal) : altDal !== undefined)) throw new Error(`Bilinmeyen teknoloji: ${anahtar}`);
  return { dal, altDal, ad: altDal ? `${dal.ad}: ${altDal}` : dal.ad };
}

/** Ülkenin bir teknolojideki seviyesi */
export const tek = (d: OyunDurumu, ulke: string, anahtar: string): number => d.ulkeler[ulke]?.teknoloji[anahtar] ?? 0;

/** Sanayi dalının etkin seviyesi: Bilgisayar alt dalı her seviyede Sanayi etkisini +%10 artırır */
export const sanayiEtkisi = (d: OyunDurumu, ulke: string): number => tek(d, ulke, 'sanayi') * (1 + 0.1 * tek(d, ulke, 'refah/Bilgisayar'));

/** Refah dalının toplam seviyesi (bütün alt dallar) */
export const refahSeviyesi = (d: OyunDurumu, ulke: string): number =>
  DAL.refah.altDallar!.reduce((s, a) => s + tek(d, ulke, `refah/${a}`), 0);

/** Araştırma yuvası: 1 temel + her Eğitim ve Araştırma Binası + Demokrasi */
export function arastirmaYuvasi(d: OyunDurumu, ulke: string): number {
  const bina = d.eyaletler.filter(e => e.sahip === ulke && (e.binalar.egitim ?? 0) > 0).length;
  return TEMEL_ARASTIRMA_YUVASI + bina + YONETIM[d.ulkeler[ulke].yonetim].arastirmaYuvasi;
}

/** Tur başına ilerleme: 1 × (1 + Eğitim seviyesi × 0,25) × ülke özelliği; başkentte enerji yoksa yarı hız */
export function arastirmaHizi(d: OyunDurumu, ulke: string): number {
  const u = d.ulkeler[ulke];
  const enerji = d.eyaletler[u.baskent]?.enerjili === false ? 0.5 : 1;
  return (1 + tek(d, ulke, 'egitim') * 0.25) * (1 + etki(ulke, 'arastirma') / 100) * enerji;
}

/** Sıradaki i. işin ulaşacağı seviye (aynı teknolojinin öndeki işleri sayılır) */
export function siradakiSeviye(d: OyunDurumu, ulke: string, i: number): number {
  const sira = d.ulkeler[ulke].arastirmaSirasi;
  return tek(d, ulke, sira[i]) + sira.slice(0, i).filter(x => x === sira[i]).length + 1;
}

export const nadirGerekir = (seviye: number): number => NADIR_ELEMENT_GEREKSINIMI[seviye] ?? 0;

export function arastirmaEkle(d: OyunDurumu, ulke: string, anahtar: string): void {
  const { dal } = dalBilgisi(anahtar);
  const u = d.ulkeler[ulke];
  const seviye = tek(d, ulke, anahtar) + u.arastirmaSirasi.filter(x => x === anahtar).length + 1;
  if (seviye > dal.enYuksekSeviye) throw new Error('En yüksek seviyeye ulaşıldı');
  u.arastirmaSirasi.push(anahtar);
}

/** Sıradan çıkarır; aynı teknolojinin daha sonraki seviyeleri de çıkar. Başlamışsa ilerleme silinir, nadir element iade edilir. */
export function arastirmaCikar(d: OyunDurumu, ulke: string, i: number): void {
  const u = d.ulkeler[ulke], anahtar = u.arastirmaSirasi[i];
  if (anahtar === undefined) throw new Error('Sırada böyle bir araştırma yok');
  const ilk = u.arastirmaSirasi.indexOf(anahtar) === i;
  if (ilk && anahtar in u.arastirmaIlerlemesi) {
    u.stok['Nadir Element'] = (u.stok['Nadir Element'] ?? 0) + nadirGerekir(siradakiSeviye(d, ulke, i));
    delete u.arastirmaIlerlemesi[anahtar];
  }
  u.arastirmaSirasi = u.arastirmaSirasi.filter((x, j) => j < i || x !== anahtar);
}

/** Sırada bir öne alır (aynı teknolojinin seviyeleri yer değiştirmez) */
export function arastirmaOneAl(d: OyunDurumu, ulke: string, i: number): void {
  const sira = d.ulkeler[ulke].arastirmaSirasi;
  if (i <= 0 || i >= sira.length || sira[i] === sira[i - 1]) return;
  [sira[i - 1], sira[i]] = [sira[i], sira[i - 1]];
}

export interface AktifArastirma { sira: number; anahtar: string; seviye: number; ilerleme: number; tur: number; bekliyor?: string }

/**
 * Bu tur ilerleyecek işler: sıranın başından, yuva sayısı kadar; aynı teknolojiden tek iş.
 * Nadir elementi yetmeyen ve henüz başlamamış iş atlanır (bekler), yerine sıradaki geçer.
 */
export function aktifArastirmalar(d: OyunDurumu, ulke: string): AktifArastirma[] {
  const u = d.ulkeler[ulke];
  const yuva = arastirmaYuvasi(d, ulke);
  let nadir = u.stok['Nadir Element'] ?? 0;
  const sonuc: AktifArastirma[] = [];
  const gorulen = new Set<string>();
  u.arastirmaSirasi.forEach((anahtar, i) => {
    if (gorulen.has(anahtar)) return;
    gorulen.add(anahtar);
    const seviye = siradakiSeviye(d, ulke, i);
    const basladi = anahtar in u.arastirmaIlerlemesi;
    const gereken = nadirGerekir(seviye);
    const tur = dalBilgisi(anahtar).dal.seviyeTuru;
    if (sonuc.filter(x => !x.bekliyor).length >= yuva) return;
    if (!basladi && gereken > nadir) {
      sonuc.push({ sira: i, anahtar, seviye, ilerleme: 0, tur, bekliyor: `${gereken} nadir element gerekiyor` });
      return;
    }
    if (!basladi) nadir -= gereken;
    sonuc.push({ sira: i, anahtar, seviye, ilerleme: u.arastirmaIlerlemesi[anahtar] ?? 0, tur });
  });
  return sonuc;
}

/** Tur aşaması: aktif işler ilerler; biten seviye işlenir ve sıradan çıkar. */
export function arastirmaAsamasi({ d, rapor }: TurBaglami): void {
  for (const u of Object.values(d.ulkeler)) {
    if (!u.hayatta || !u.arastirmaSirasi.length) continue;
    const hiz = arastirmaHizi(d, u.anahtar);
    const biten: number[] = [];
    for (const a of aktifArastirmalar(d, u.anahtar)) {
      if (a.bekliyor) continue;
      if (!(a.anahtar in u.arastirmaIlerlemesi)) {
        u.stok['Nadir Element'] = (u.stok['Nadir Element'] ?? 0) - nadirGerekir(a.seviye);
        u.arastirmaIlerlemesi[a.anahtar] = 0;
      }
      u.arastirmaIlerlemesi[a.anahtar] += hiz;
      if (u.arastirmaIlerlemesi[a.anahtar] + 1e-9 < a.tur) continue;
      u.teknoloji[a.anahtar] = a.seviye;
      delete u.arastirmaIlerlemesi[a.anahtar];
      biten.push(a.sira);
      if (u.anahtar === d.oyuncu) rapor('bilgi', `Araştırma tamamlandı: ${dalBilgisi(a.anahtar).ad} seviye ${a.seviye}.`);
    }
    u.arastirmaSirasi = u.arastirmaSirasi.filter((_, i) => !biten.includes(i));
  }
}
