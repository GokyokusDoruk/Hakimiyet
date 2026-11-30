/**
 * Oyunun sonu (TASARIM 1, 1.1, denge önerisi 1 ve 5):
 * - Kaybetme: başkentin düşmesi.
 * - Kazanma: dünya eyaletlerinin %30'u + ortalama bağlılık şartı (Hızlı ve Normal %50, Uzun %75). Bir bot bu şartı sağlarsa oyuncu kaybeder.
 * - Tur sınırında (100/150/250) kimse sağlamadıysa en yüksek Hâkimiyet Puanı kazanır.
 * - Hâkimiyet Puanı = (eyalet ÷ başlangıç eyaleti) × ortalama bağlılık + 10 × teknoloji seviyeleri + 10 × refah seviyeleri.
 */
import { HARITA } from '../veri/harita';
import { OYUN_SURELERI } from '../veri/tablolar';
import type { OyunDurumu } from './durum';
import type { TurBaglami } from './tur';
import { refahSeviyesi } from './teknoloji';
import { yuvarla } from './sayi';

/** Son kaç turda puan sıralaması ön plana çıkar */
export const SON_TURLAR = 20;
/** Kazanma şartının bu kadarına yaklaşan ülke herkese ilan edilir */
export const YAKLASMA = 0.8;

export const ortalamaBaglilik = (d: OyunDurumu, ulke: string): number => {
  const b = d.eyaletler.filter(e => e.sahip === ulke);
  return b.length ? Math.round(b.reduce((s, e) => s + e.baglilik, 0) / b.length) : 0;
};

/** Ülkenin oyun başındaki eyalet sayısı (haritadaki kendi eyaletleri) */
export const baslangicEyaleti = (ulke: string): number => Math.max(1, HARITA.eyaletler.filter(e => e.ulke === ulke).length);

/**
 * Hâkimiyet Puanı büyümeyi ölçer (G25, kullanıcı kararı): büyük ülkeler baştan önde başlamasın.
 * Puan = (eyalet sayısı ÷ başlangıçtaki eyalet sayısı) × ortalama bağlılık + 10 × teknoloji + 10 × refah.
 */
export function hakimiyetPuani(d: OyunDurumu, ulke: string): number {
  const eyalet = d.eyaletler.filter(e => e.sahip === ulke).length;
  const teknoloji = Object.values(d.ulkeler[ulke].teknoloji).reduce((s, n) => s + n, 0);
  return yuvarla((eyalet / baslangicEyaleti(ulke)) * ortalamaBaglilik(d, ulke) + 10 * teknoloji + 10 * refahSeviyesi(d, ulke));
}

/** Yarışan ülkeler: oyuncu ve botlar (hayatta olanlar) */
export const yarisanlar = (d: OyunDurumu) => Object.values(d.ulkeler).filter(u => u.hayatta && (u.rol === 'oyuncu' || u.rol === 'bot')).map(u => u.anahtar);

export function puanSiralamasi(d: OyunDurumu): { ulke: string; puan: number }[] {
  return yarisanlar(d).map(ulke => ({ ulke, puan: hakimiyetPuani(d, ulke) })).sort((a, b) => b.puan - a.puan || a.ulke.localeCompare(b.ulke));
}

export interface ZaferDurumu { eyaletPayi: number; hedefPay: number; baglilik: number; hedefBaglilik: number; saglandi: boolean; yakinlik: number }

/** Kazanma şartına ne kadar yakın: 0–1 (iki şartın küçüğü) */
export function zaferDurumu(d: OyunDurumu, ulke: string): ZaferDurumu {
  const kural = OYUN_SURELERI[d.sure];
  const eyalet = d.eyaletler.filter(e => e.sahip === ulke).length;
  const hedefEyalet = yuvarla(d.eyaletler.length * kural.eyaletOrani);
  const baglilik = ortalamaBaglilik(d, ulke);
  return {
    eyaletPayi: Math.round((eyalet / d.eyaletler.length) * 100), hedefPay: Math.round(kural.eyaletOrani * 100),
    baglilik, hedefBaglilik: kural.bagliligi,
    saglandi: eyalet >= hedefEyalet && baglilik >= kural.bagliligi,
    yakinlik: Math.min(eyalet / hedefEyalet, baglilik / kural.bagliligi, 1),
  };
}

/** Tur aşaması (Kazanma ve kaybetme kontrolü) */
export function sonKontrol({ d, rapor }: TurBaglami): void {
  for (const u of Object.values(d.ulkeler)) {
    if (u.hayatta && d.eyaletler[u.baskent].sahip !== u.anahtar) {
      u.hayatta = false;
      rapor('savas', `${HARITA.ulkeler[u.anahtar].ad} başkentini kaybetti.`);
    }
  }
  const siralama = puanSiralamasi(d).slice(0, 5);
  if (!d.ulkeler[d.oyuncu].hayatta) {
    d.sonuc = { tur: d.tur, kazanan: null, neden: 'baskentDustu', siralama };
    return;
  }
  // Kazanma şartı: önce oyuncu, sonra botlar
  for (const u of [d.oyuncu, ...yarisanlar(d).filter(x => x !== d.oyuncu)]) {
    if (zaferDurumu(d, u).saglandi) { d.sonuc = { tur: d.tur, kazanan: u, neden: 'fetih', siralama }; return; }
  }
  if (d.tur >= OYUN_SURELERI[d.sure].tur) {
    d.sonuc = { tur: d.tur, kazanan: siralama[0]?.ulke ?? null, neden: 'puan', siralama };
    return;
  }
  // Yaklaşan ülke herkese ilan edilir (bir kez)
  for (const u of yarisanlar(d)) {
    if (u === d.oyuncu || d.ilanEdilenler.includes(u) || zaferDurumu(d, u).yakinlik < YAKLASMA) continue;
    d.ilanEdilenler.push(u);
    rapor('uyari', `${HARITA.ulkeler[u].ad} dünya hâkimiyetine yaklaşıyor (kazanma şartının %${Math.round(YAKLASMA * 100)}'i).`);
  }
  if (d.tur === OYUN_SURELERI[d.sure].tur - SON_TURLAR) rapor('bilgi', `Son ${SON_TURLAR} tur: süre dolunca en yüksek Hâkimiyet Puanı kazanır.`);
}
