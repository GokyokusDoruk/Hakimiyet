import ham from './harita.json';

/** Haritada çıkabilen doğal kaynaklar (TASARIM v0.6). Gıda doğal kaynak değildir. */
export const DOGAL_KAYNAKLAR = [
  'İnşaat Malzemeleri', 'Demir', 'Petrol', 'Doğalgaz', 'Uranyum', 'Platin', 'Zümrüt', 'Elmas', 'Nadir Element',
] as const;
export type DogalKaynak = (typeof DOGAL_KAYNAKLAR)[number];

export interface UlkeVerisi {
  /** Türkçe ad */
  ad: string;
  kultur: string;
  km2: number;
  /** Ülkenin dış sınırı (SVG yolu, sınır çizgisi için) */
  sinir: string;
}

export interface EyaletVerisi {
  id: number;
  /** Ülke anahtarı (Natural Earth İngilizce adı, örn. "Turkey") */
  ulke: string;
  ad: string;
  /** SVG yol verisi, harita koordinatlarında */
  yol: string;
  /** Ağırlık merkezi, harita koordinatlarında */
  x: number;
  y: number;
  lon: number;
  lat: number;
  /** Harita koordinatlarında alan (piksel²) */
  alan: number;
  kaynaklar: DogalKaynak[];
}

export interface HaritaVerisi {
  kaynak: string;
  genislik: number;
  yukseklik: number;
  ulkeler: Record<string, UlkeVerisi>;
  eyaletler: EyaletVerisi[];
  /** komsu[i]: i numaralı eyaletin komşularının id'leri (deniz geçişleri dahil) */
  komsu: number[][];
  /** Deniz geçişleri: [a, b] eyalet id çiftleri */
  deniz: [number, number][];
}

// JSON tipi çok büyük ve dar (tuple bilgisi yok); şekli testler doğruluyor.
export const HARITA = ham as unknown as HaritaVerisi;

export const eyaletlerOf = (ulke: string): EyaletVerisi[] => HARITA.eyaletler.filter(e => e.ulke === ulke);
