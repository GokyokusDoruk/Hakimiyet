/**
 * Binalar ve üretim sırası (TASARIM 6, v0.5): her eyaletin kendi sırası vardır, aynı anda tek inşaat ilerler.
 * Bina inşaat malzemesiyle, sıraya eklenirken ödenir. Sıradan çıkarılan iş tam iade edilir.
 */
import { HARITA } from '../veri/harita';
import { ATOM_BOMBASI, BINA, BINALAR, binaMaliyeti, type Bina } from '../veri/tablolar';
import type { EyaletDurumu, OyunDurumu } from './durum';
import type { TurBaglami } from './tur';
import { etki } from './ekonomi';
import { yuvarla } from './sayi';
import { sanayiEtkisi, tek } from './teknoloji';

/** Henüz kurulamayan binalar (şu an yok; ileride gerekirse) */
export const HENUZ_KURULAMAZ = new Set<string>();

const MALZEME = 'İnşaat Malzemeleri';

/** Bir binanın sıraya eklenirse ulaşacağı seviye (sıradakiler dahil). */
export function siradakiSeviye(e: EyaletDurumu, bina: string): number {
  return (e.binalar[bina] ?? 0) + e.insaatSirasi.filter(i => i.bina === bina).length + 1;
}

/** Bir seviyenin inşaat malzemesi maliyeti; ülke özelliği (Bina maliyeti -%10) uygulanır. */
export function insaatMaliyeti(ulke: string, seviye: number, d?: OyunDurumu): number {
  const sanayi = d ? Math.max(0, 1 - 0.1 * sanayiEtkisi(d, ulke)) : 1; // Sanayi: inşaat ihtiyacı -%10
  return yuvarla(binaMaliyeti(seviye).insaat * (1 + etki(ulke, 'binaMaliyeti') / 100) * sanayi);
}

export interface InsaatSecenegi {
  bina: Bina;
  seviye: number;
  maliyet: number;
  /** Kurulamıyorsa nedeni */
  engel?: string;
}

/** Eyalette kurulabilecek binalar. Madenler ve fabrikalar sadece kaynağı olan eyalette listelenir. */
export function insaatSecenekleri(d: OyunDurumu, ulke: string, eyalet: number): InsaatSecenegi[] {
  const e = d.eyaletler[eyalet];
  if (e.sahip !== ulke) return [];
  const kaynaklar = HARITA.eyaletler[eyalet].kaynaklar;
  const malzeme = d.ulkeler[ulke].stok[MALZEME] ?? 0;
  return BINALAR
    .filter(b => !HENUZ_KURULAMAZ.has(b.id) && (!b.gerekenKaynak || kaynaklar.includes(b.gerekenKaynak)))
    .map(b => {
      const seviye = siradakiSeviye(e, b.id);
      const maliyet = insaatMaliyeti(ulke, Math.min(seviye, b.enYuksekSeviye), d);
      const engel = seviye > b.enYuksekSeviye ? 'En yüksek seviyede'
        : b.id === 'atomTesisi' && tek(d, ulke, 'kaynak/Uranyum') < ATOM_BOMBASI.gerekenUranyumSeviyesi
          ? `Kaynak dalında Uranyum ${ATOM_BOMBASI.gerekenUranyumSeviyesi}. seviye gerekli`
        : maliyet > malzeme ? 'İnşaat malzemesi yetmiyor' : undefined;
      return { bina: b, seviye, maliyet, engel };
    });
}

/** Sıraya bina ekler ve malzemeyi öder. */
export function insaatEkle(d: OyunDurumu, ulke: string, eyalet: number, binaId: string): void {
  const s = insaatSecenekleri(d, ulke, eyalet).find(x => x.bina.id === binaId);
  if (!s) throw new Error(`${binaId} bu eyalette kurulamaz`);
  if (s.engel) throw new Error(s.engel);
  const stok = d.ulkeler[ulke].stok;
  stok[MALZEME] = (stok[MALZEME] ?? 0) - s.maliyet;
  // Askerî teknoloji kale yapım süresini seviye başına %10 kısaltır
  const sure = binaId === 'kale' ? Math.max(1, Math.round(s.bina.seviyeTuru * (1 - 0.1 * tek(d, ulke, 'askeri')))) : s.bina.seviyeTuru;
  d.eyaletler[eyalet].insaatSirasi.push({ bina: binaId, seviye: s.seviye, kalanTur: sure, maliyet: s.maliyet });
}

/**
 * Sıradaki bir işi çıkarır; aynı binanın daha yüksek seviyeleri de çıkar (önceki seviye olmadan yapılamaz).
 * Malzeme tam iade edilir. İade edilen miktarı döner.
 */
export function insaatIptal(d: OyunDurumu, ulke: string, eyalet: number, sira: number): number {
  const e = d.eyaletler[eyalet];
  if (e.sahip !== ulke) throw new Error('Bu eyalet senin değil');
  const is = e.insaatSirasi[sira];
  if (!is) throw new Error('Sırada böyle bir iş yok');
  const cikan = e.insaatSirasi.filter((x, i) => i === sira || (i > sira && x.bina === is.bina));
  e.insaatSirasi = e.insaatSirasi.filter(x => !cikan.includes(x));
  const iade = cikan.reduce((t, x) => t + (x.maliyet ?? insaatMaliyeti(ulke, x.seviye, d)), 0);
  const stok = d.ulkeler[ulke].stok;
  stok[MALZEME] = (stok[MALZEME] ?? 0) + iade;
  return iade;
}

/** Tur aşaması: her eyalette sıranın başındaki iş bir tur ilerler; biten bina kurulur. */
export function insaatAsamasi({ d, rapor }: TurBaglami): void {
  for (const e of d.eyaletler) {
    const is = e.insaatSirasi[0];
    if (!is || e.sahip === null) continue;
    is.kalanTur -= 1;
    if (is.kalanTur > 0) continue;
    e.binalar[is.bina] = is.seviye;
    e.insaatSirasi.shift();
    if (e.sahip === d.oyuncu) {
      const b = BINA[is.bina];
      rapor('bilgi', `${HARITA.eyaletler[e.id].ad}: ${b.ad}${b.enYuksekSeviye > 1 ? ` seviye ${is.seviye}` : ''} tamamlandı.`);
    }
  }
}
