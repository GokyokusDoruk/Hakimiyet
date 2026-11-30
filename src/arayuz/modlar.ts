/**
 * Harita modları: her eyaletin hangi renkle boyanacağı ve açıklama (lejant). Saf; test edilir.
 */
import { DOGAL_KAYNAKLAR, HARITA, type DogalKaynak } from '../veri/harita';
import { KULTURLER, type Kultur } from '../veri/kultur';
import { KAYNAK_DEGERI } from '../veri/tablolar';
import { OYNANABILIR } from '../veri/ulkeler';
import type { OyunDurumu } from '../oyun/durum';
import { isyanRiski } from '../oyun/toplum';

export const HARITA_MODLARI = ['siyasi', 'kaynak', 'nufus', 'kultur', 'baglilik', 'isyan', 'enerji'] as const;
export type HaritaModu = (typeof HARITA_MODLARI)[number];

export const MOD_ADI: Record<HaritaModu, string> = {
  siyasi: 'Siyasi', kaynak: 'Kaynak', nufus: 'Nüfus', kultur: 'Kültür', baglilik: 'Bağlılık', isyan: 'İsyan riski', enerji: 'Enerji',
};

export interface LejantSatiri { renk: string; ad: string }

export const OYUNCU_RENGI = '#b8433a';
export const PASIF_RENGI = '#3a4152';
export const OZERK_RENGI = '#6b6f78';
const BOS_RENGI = '#283044';

/**
 * Komşu ülkeler farklı renkte görünsün diye ülkeler sınır komşuluğuna göre boyanır (açgözlü graf boyama).
 * Kırmızı tonlar oyuncuya ayrıldığı için palette yok. Oynanamayan ülkeler aynı tonun soluk hâliyle çizilir.
 */
const TONLAR = [40, 62, 95, 140, 175, 200, 225, 255, 285, 315];

function ulkeKomsulari(): Map<string, Set<string>> {
  const k = new Map<string, Set<string>>();
  for (const u of Object.keys(HARITA.ulkeler)) k.set(u, new Set());
  HARITA.komsu.forEach((liste, a) => {
    const ua = HARITA.eyaletler[a].ulke;
    for (const b of liste) { const ub = HARITA.eyaletler[b].ulke; if (ua !== ub) k.get(ua)!.add(ub); }
  });
  return k;
}

export const ULKE_KOMSULARI = ulkeKomsulari();

/** Ülke → palet sırası. En çok komşusu olandan başlanır; komşuların kullanmadığı, en az kullanılan ton seçilir. */
export const ULKE_TONU: Record<string, number> = (() => {
  const ton: Record<string, number> = {};
  const kullanim = TONLAR.map(() => 0);
  const sira = [...ULKE_KOMSULARI.keys()].sort((a, b) => ULKE_KOMSULARI.get(b)!.size - ULKE_KOMSULARI.get(a)!.size || a.localeCompare(b));
  for (const u of sira) {
    const dolu = new Set([...ULKE_KOMSULARI.get(u)!].map(k => ton[k]).filter(t => t !== undefined));
    const bos = TONLAR.map((_, i) => i).filter(i => !dolu.has(i));
    const secilen = (bos.length ? bos : TONLAR.map((_, i) => i)).reduce((en, i) => (kullanim[i] < kullanim[en] ? i : en));
    ton[u] = secilen;
    kullanim[secilen]++;
  }
  return ton;
})();

/** Ülkenin haritadaki rengi; komşularınınkinden farklıdır. */
export function ulkeRengi(anahtar: string): string {
  const i = ULKE_TONU[anahtar] ?? 0;
  const acik = i % 2 === 0 ? 40 : 47;
  return anahtar in OYNANABILIR ? `hsl(${TONLAR[i]},42%,${acik}%)` : `hsl(${TONLAR[i]},30%,${acik - 9}%)`;
}

export const KAYNAK_RENGI: Record<DogalKaynak, string> = {
  'İnşaat Malzemeleri': '#9c8b72', 'Demir': '#7d8796', 'Petrol': '#c07a2c', 'Doğalgaz': '#4f8fc0', 'Uranyum': '#8bc34a',
  'Platin': '#cfd8dc', 'Zümrüt': '#2e9e6b', 'Elmas': '#b3e5fc', 'Nadir Element': '#b46be0',
};

const KULTUR_RENGI = Object.fromEntries(KULTURLER.map((k, i) => [k, `hsl(${Math.round((i * 360) / KULTURLER.length)},38%,45%)`])) as Record<Kultur, string>;

/** Nüfus eşikleri (bin kişi) ve renkleri */
const NUFUS_BASAMAKLARI: [number, string, string][] = [
  [1000, '#1e3a5f', '1 milyondan az'],
  [5000, '#2f5d7c', '1–5 milyon'],
  [20000, '#4b8a8f', '5–20 milyon'],
  [50000, '#a6a05a', '20–50 milyon'],
  [Infinity, '#d9b25f', '50 milyondan fazla'],
];

/** %0 kırmızı → %50 sarı → %100 yeşil */
export function yuzdeRengi(yuzde: number): string {
  const t = Math.min(100, Math.max(0, yuzde)) / 100;
  return `hsl(${Math.round(t * 120)},55%,40%)`;
}

export function enDegerliKaynak(kaynaklar: readonly DogalKaynak[]): DogalKaynak | null {
  return kaynaklar.reduce<DogalKaynak | null>((en, k) => (en === null || KAYNAK_DEGERI[k] > KAYNAK_DEGERI[en] ? k : en), null);
}

export function eyaletRengi(mod: HaritaModu, d: OyunDurumu, id: number): string {
  const e = d.eyaletler[id];
  const veri = HARITA.eyaletler[id];
  const benim = e.sahip === d.oyuncu;
  switch (mod) {
    case 'siyasi':
      if (e.sahip === null) return OZERK_RENGI;
      if (benim) return OYUNCU_RENGI;
      return ulkeRengi(e.sahip);
    case 'kaynak': {
      const k = enDegerliKaynak(veri.kaynaklar);
      return k ? KAYNAK_RENGI[k] : BOS_RENGI;
    }
    case 'nufus':
      return NUFUS_BASAMAKLARI.find(([sinir]) => e.nufusBin < sinir)![1];
    case 'kultur':
      return KULTUR_RENGI[HARITA.ulkeler[e.cekirdek].kultur as Kultur] ?? BOS_RENGI;
    case 'baglilik':
      return benim ? yuzdeRengi(e.baglilik) : BOS_RENGI;
    case 'isyan':
      return benim ? yuzdeRengi(100 - isyanRiski(d, e)) : e.sahip === null ? OZERK_RENGI : BOS_RENGI;
    case 'enerji':
      return benim ? (e.enerjili ? '#3f9a62' : e.enerjiAcik ? '#c0463f' : '#5a4a3a') : BOS_RENGI;
  }
}

export function lejant(mod: HaritaModu): LejantSatiri[] {
  switch (mod) {
    case 'siyasi':
      return [{ renk: OYUNCU_RENGI, ad: 'Senin ülken' }, { renk: PASIF_RENGI, ad: 'Oynanamayan ülke (soluk)' }, { renk: OZERK_RENGI, ad: 'Özerk bölge' }];
    case 'kaynak':
      return [...DOGAL_KAYNAKLAR].sort((a, b) => KAYNAK_DEGERI[b] - KAYNAK_DEGERI[a]).map(k => ({ renk: KAYNAK_RENGI[k], ad: k }));
    case 'nufus':
      return NUFUS_BASAMAKLARI.map(([, renk, ad]) => ({ renk, ad }));
    case 'kultur':
      return KULTURLER.map(k => ({ renk: KULTUR_RENGI[k], ad: k }));
    case 'baglilik':
      return [{ renk: yuzdeRengi(0), ad: '%0' }, { renk: yuzdeRengi(50), ad: '%50' }, { renk: yuzdeRengi(100), ad: '%100' }];
    case 'isyan':
      return [{ renk: yuzdeRengi(100), ad: 'Risk yok' }, { renk: yuzdeRengi(60), ad: '%40 uyarı' }, { renk: yuzdeRengi(40), ad: '%60 isyan edebilir' }, { renk: OZERK_RENGI, ad: 'Özerk' }];
    case 'enerji':
      return [{ renk: '#3f9a62', ad: 'Enerjisi var' }, { renk: '#c0463f', ad: 'Enerji yetmiyor' }, { renk: '#5a4a3a', ad: 'Enerjisi kesildi' }];
  }
}
