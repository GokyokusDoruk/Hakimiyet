/**
 * Oyun tabloları tek yerde (TASARIM v0.4–v0.6). Sayılar taslaktır; G25 denge simülasyonunda ayarlanacak.
 * Bütün kaynak miktarları tam sayıdır.
 */
import type { DogalKaynak } from './harita';

// ---------- Kaynaklar ----------

export const ISLENMIS_URUNLER = ['Çip', 'Pırlanta', 'Mücevher', 'İşlenmiş Nadir Element'] as const;
export type IslenmisUrun = (typeof ISLENMIS_URUNLER)[number];
export type Kaynak = DogalKaynak | IslenmisUrun | 'Gıda' | 'Altın';

/** Takas değeri, 1 birim = altın karşılığı (TASARIM 8.1, v0.5, v0.6). */
export const KAYNAK_DEGERI: Record<Exclude<Kaynak, 'Altın'>, number> = {
  'Gıda': 3, 'İnşaat Malzemeleri': 6, 'Demir': 8, 'Doğalgaz': 8, 'Petrol': 10, 'Platin': 24,
  'Zümrüt': 30, 'Elmas': 36, 'Uranyum': 40, 'Çip': 42, 'Nadir Element': 45, 'Mücevher': 48, 'Pırlanta': 54,
  'İşlenmiş Nadir Element': 90,
};
export const ENERJI_DEGERI = 4;

// ---------- Enerji (TASARIM 5.3, v0.6; taslak sayılar) ----------

/** Enerji binaları: seviye başına üretim; yakıt gerekiyorsa seviye başına yakıt. */
export const ENERJI_URETIMI: Record<string, { enerji: number; yakit?: Kaynak; yakitMiktari?: number }> = {
  ruzgar: { enerji: 2 },
  baraj: { enerji: 5 },
  dogalgazRafinerisi: { enerji: 8, yakit: 'Doğalgaz', yakitMiktari: 2 },
  nukleerSantral: { enerji: 30, yakit: 'Uranyum', yakitMiktari: 1 },
};
/** Enerjiye ayrılan 1 petrol bu kadar enerji verir. */
export const PETROL_ENERJISI = 2;
/** Eyaletin temel enerji ihtiyacı: her 10 milyon kişi için 1 (en az 1). */
export const ENERJI_TEMEL_KISI_BIN = 10_000;
/** Binaların seviye başına ek enerji ihtiyacı (listede olmayanlar enerji istemez). */
export const BINA_ENERJI_IHTIYACI: Partial<Record<string, number>> = {
  tasOcagi: 1, demirMadeni: 1, petrolKuyusu: 1, dogalgazKuyusu: 1, uranyumMadeni: 1, platinMadeni: 1, zumrutMadeni: 1,
  elmasMadeni: 1, nadirElementMadeni: 1, cipFabrikasi: 2, pirlantaAtolyesi: 2, mucevherAtolyesi: 2, nadirIsleme: 3,
  hastane: 2, egitim: 3, kale: 1, atomTesisi: 5,
};

// ---------- Vergi, askere alma, yönetim ----------

/** Kişi başı vergi: milyon kişi başına altın (v0.5). */
export const VERGI_SEVIYELERI = [
  { ad: 'Sıfır', milyonBasina: 0, mutluluk: 10 },
  { ad: 'Az', milyonBasina: 5, mutluluk: 5 },
  { ad: 'Orta', milyonBasina: 10, mutluluk: 0 },
  { ad: 'Çok', milyonBasina: 20, mutluluk: -10 },
  { ad: 'Aşırı', milyonBasina: 30, mutluluk: -25 },
] as const;

/** Askere alma: nüfusun yüzde kaçı askerde olacak (binde olarak, tam sayı). */
export const ASKERE_ALMA_SEVIYELERI = [
  { ad: 'Yok', binde: 0, mutluluk: 0 },
  { ad: 'Gönüllü', binde: 5, mutluluk: 0 },
  { ad: 'Zorunlu', binde: 10, mutluluk: -2 },
  { ad: 'Toplama', binde: 30, mutluluk: -5 },
  { ad: 'Seferberlik', binde: 50, mutluluk: -10 },
] as const;
/** Eyalet her tur hedefle mevcut arasındaki farkın onda birini askere alır. */
export const ASKERE_ALMA_HIZI = 0.1;
/** Her 5 bin yeni asker için 1 demir. */
export const ASKER_BASINA_DEMIR_BIN = 5;
/** Bir ordu en az 10 bin askerdir. */
export const EN_KUCUK_ORDU_BIN = 10;

export type YonetimSekli = 'Nötr' | 'Demokrasi' | 'Otoriter';
export const YONETIM: Record<YonetimSekli, { vergi: number; askereAlma: number; mutluluk: number; arastirmaYuvasi: number }> = {
  'Nötr': { vergi: 1, askereAlma: 1, mutluluk: 0, arastirmaYuvasi: 0 },
  // Demokrasi +2 araştırma yuvası (kullanıcı kararı, G15)
  'Demokrasi': { vergi: 0.7, askereAlma: 0.2, mutluluk: 15, arastirmaYuvasi: 2 },
  'Otoriter': { vergi: 1.3, askereAlma: 2, mutluluk: -15, arastirmaYuvasi: 0 },
};
export const YONETIM_KILIDI_TUR = 10;

/** Ordu bakımı: her bin asker için tur başına altın (taslak, G25'te dengelenecek). */
export const ORDU_BAKIMI_BIN = 1;

// ---------- Gıda ----------

/** Tarım Arazisi ve Hayvancılık Çiftliği üretimi, seviye 1–10 (v0.5). */
export const GIDA_URETIMI = [3, 7, 13, 19, 26, 34, 43, 53, 64, 76] as const;
/** Her 10 milyon kişi tur başına 1 gıda yer (v0.7). Sonuç en yakın tam sayıya yuvarlanır. */
export const GIDA_TUKETIMI = { kisiBin: 10_000, gida: 1 } as const;

// ---------- Nüfus (taslak, G25'te dengelenecek) ----------

/** Gıda yeterliyse eyalet nüfusu tur başına bu oranda artar (binde 1 ≈ yılda %1,2). */
export const NUFUS_ARTISI_TUR = 0.001;
/** Hastane nüfus artışını bu oranda hızlandırır (+%5). */
export const HASTANE_NUFUS_ARTISI = 0.05;
/** Gıda tamamen yetmezse eyalet nüfusu tur başına bu oranda azalır; kısmi açıkta orantılı. */
export const KITLIK_KAYBI_TUR = 0.01;
/** Başlangıçta çiftlikler tüketimin en az bu katını karşılayacak kadar yükseltilir. */
export const BASLANGIC_GIDA_PAYI = 1.2;

// ---------- Binalar ----------

/** Maden üretimi, seviye 1–5 (v0.5). Madensiz eyalet her kaynaktan 1 üretir (v0.6). */
export const MADEN_URETIMI = [2, 4, 7, 11, 16] as const;
export const MADENSIZ_URETIM = 1;

export type BinaTuru = 'gida' | 'maden' | 'isleme' | 'enerji' | 'askeri' | 'yonetim';

export interface Bina {
  id: string;
  ad: string;
  tur: BinaTuru;
  enYuksekSeviye: number;
  /** Bir seviyenin yapım süresi (tur) */
  seviyeTuru: number;
  /** Kurulabilmesi için eyalette bulunması gereken doğal kaynak */
  gerekenKaynak?: DogalKaynak;
  /** Ürettiği ya da işlediği kaynak */
  urun?: Kaynak;
  /** İşleme binaları: seviye başına harcanan hammadde */
  hammadde?: Kaynak;
  aciklama: string;
}

const maden = (id: string, ad: string, k: DogalKaynak): Bina => ({
  id, ad, tur: 'maden', enYuksekSeviye: 5, seviyeTuru: 5, gerekenKaynak: k, urun: k,
  aciklama: `${k} üretimi (seviyeye göre ${MADEN_URETIMI.join(' · ')})`,
});

export const BINALAR: Bina[] = [
  { id: 'tarim', ad: 'Tarım Arazisi', tur: 'gida', enYuksekSeviye: 10, seviyeTuru: 5, urun: 'Gıda', aciklama: 'Gıda üretimi' },
  { id: 'hayvancilik', ad: 'Hayvancılık Çiftliği', tur: 'gida', enYuksekSeviye: 10, seviyeTuru: 5, urun: 'Gıda', aciklama: 'Gıda üretimi' },
  maden('tasOcagi', 'Taş Ocağı', 'İnşaat Malzemeleri'),
  maden('demirMadeni', 'Demir Madeni', 'Demir'),
  maden('petrolKuyusu', 'Petrol Kuyusu', 'Petrol'),
  maden('dogalgazKuyusu', 'Doğalgaz Kuyusu', 'Doğalgaz'),
  maden('uranyumMadeni', 'Uranyum Madeni', 'Uranyum'),
  maden('platinMadeni', 'Platin Madeni', 'Platin'),
  maden('zumrutMadeni', 'Zümrüt Madeni', 'Zümrüt'),
  maden('elmasMadeni', 'Elmas Madeni', 'Elmas'),
  maden('nadirElementMadeni', 'Nadir Element Madeni', 'Nadir Element'),
  { id: 'cipFabrikasi', ad: 'Çip Fabrikası', tur: 'isleme', enYuksekSeviye: 5, seviyeTuru: 5, gerekenKaynak: 'Platin', hammadde: 'Platin', urun: 'Çip', aciklama: 'Seviye başına 1 platin → 1 çip' },
  { id: 'pirlantaAtolyesi', ad: 'Pırlanta Atölyesi', tur: 'isleme', enYuksekSeviye: 5, seviyeTuru: 5, gerekenKaynak: 'Elmas', hammadde: 'Elmas', urun: 'Pırlanta', aciklama: 'Seviye başına 1 elmas → 1 pırlanta' },
  { id: 'mucevherAtolyesi', ad: 'Mücevher Atölyesi', tur: 'isleme', enYuksekSeviye: 5, seviyeTuru: 5, gerekenKaynak: 'Zümrüt', hammadde: 'Zümrüt', urun: 'Mücevher', aciklama: 'Seviye başına 1 zümrüt → 1 mücevher' },
  { id: 'nadirIsleme', ad: 'Nadir Element İşleme Tesisi', tur: 'isleme', enYuksekSeviye: 5, seviyeTuru: 5, hammadde: 'Nadir Element', urun: 'İşlenmiş Nadir Element', aciklama: 'Seviye başına 1 nadir element → 1 işlenmiş nadir element' },
  { id: 'ruzgar', ad: 'Rüzgar Türbini', tur: 'enerji', enYuksekSeviye: 5, seviyeTuru: 5, aciklama: 'Seviye başına 2 enerji' },
  { id: 'baraj', ad: 'Baraj', tur: 'enerji', enYuksekSeviye: 5, seviyeTuru: 7, aciklama: 'Seviye başına 5 enerji' },
  { id: 'dogalgazRafinerisi', ad: 'Doğalgaz Rafinerisi', tur: 'enerji', enYuksekSeviye: 5, seviyeTuru: 5, hammadde: 'Doğalgaz', aciklama: 'Seviye başına 2 doğalgaz → 8 enerji' },
  { id: 'nukleerSantral', ad: 'Nükleer Enerji Santrali', tur: 'enerji', enYuksekSeviye: 5, seviyeTuru: 10, hammadde: 'Uranyum', aciklama: 'Seviye başına 1 uranyum → 30 enerji' },
  { id: 'kale', ad: 'Savunma Kalesi', tur: 'askeri', enYuksekSeviye: 1, seviyeTuru: 5, aciklama: 'Eyaletteki askerlerin savunma gücü ×2' },
  { id: 'atomTesisi', ad: 'Atom Bombası Tesisi', tur: 'askeri', enYuksekSeviye: 1, seviyeTuru: 10, aciklama: '50 uranyum → 1 atom bombası. Uranyum alt dalı 5. seviye ister' },
  { id: 'karakol', ad: 'Polis Karakolu', tur: 'yonetim', enYuksekSeviye: 5, seviyeTuru: 5, aciklama: 'Güvenlik, isyan riski düşer. Geri alınamaz' },
  { id: 'hastane', ad: 'Hastane', tur: 'yonetim', enYuksekSeviye: 1, seviyeTuru: 5, aciklama: 'Mutluluk +%10, nüfus artışı +%5' },
  { id: 'egitim', ad: 'Eğitim ve Araştırma Binası', tur: 'yonetim', enYuksekSeviye: 1, seviyeTuru: 10, aciklama: '+1 araştırma yuvası' },
];

export const BINA = Object.fromEntries(BINALAR.map(b => [b.id, b])) as Record<string, Bina>;

/** Doğal kaynak → o kaynağı çıkaran bina */
export const MADEN_BINASI: Record<DogalKaynak, string> = {
  'İnşaat Malzemeleri': 'tasOcagi', 'Demir': 'demirMadeni', 'Petrol': 'petrolKuyusu', 'Doğalgaz': 'dogalgazKuyusu',
  'Uranyum': 'uranyumMadeni', 'Platin': 'platinMadeni', 'Zümrüt': 'zumrutMadeni', 'Elmas': 'elmasMadeni',
  'Nadir Element': 'nadirElementMadeni',
};

/** Bir seviyenin inşaat malzemesi maliyeti ve tur başı altın bakımı (taslak). */
export const binaMaliyeti = (seviye: number) => ({ insaat: 10 * seviye, bakim: 2 * seviye });

// ---------- Teknoloji ----------

export interface TeknolojiDali {
  id: string;
  ad: string;
  enYuksekSeviye: number;
  seviyeTuru: number;
  /** Alt dalları olan dallarda her alt dal ayrı ayrı araştırılır */
  altDallar?: string[];
  etki: string;
}

export const TEKNOLOJI: TeknolojiDali[] = [
  { id: 'askeri', ad: 'Askerî', enYuksekSeviye: 5, seviyeTuru: 10, etki: 'Saldırı ve savunma +%10, kale süresi -%10, ordu bakımı -%10' },
  { id: 'istihbarat', ad: 'İstihbarat', enYuksekSeviye: 5, seviyeTuru: 10, etki: '+1 ajan yuvası, bilgi görme ve koruma +1' },
  {
    id: 'kaynak', ad: 'Kaynak', enYuksekSeviye: 5, seviyeTuru: 5, etki: 'Seçilen kaynağın üretimi +%10',
    altDallar: ['Gıda', 'İnşaat Malzemeleri', 'Demir', 'Petrol', 'Doğalgaz', 'Uranyum', 'Platin', 'Zümrüt', 'Elmas', 'Nadir Element'],
  },
  { id: 'sanayi', ad: 'Sanayi', enYuksekSeviye: 5, seviyeTuru: 10, etki: 'Demir +%10, ordu petrolü -%10, inşaat ihtiyacı -%10, fabrika +%10' },
  {
    id: 'refah', ad: 'Refah', enYuksekSeviye: 5, seviyeTuru: 10, etki: 'Refah +%25 ve alt dal bonusu',
    altDallar: ['Cep Telefonu', 'Bilgisayar', 'Yemek Tabletleri', 'Hastane Ekipmanı'],
  },
  { id: 'egitim', ad: 'Eğitim', enYuksekSeviye: 5, seviyeTuru: 10, etki: 'Araştırma hızı +%25' },
  { id: 'icGuvenlik', ad: 'İç Güvenlik', enYuksekSeviye: 5, seviyeTuru: 10, etki: 'Karakol, propaganda, isyan bastırma ve asimilasyon +%25' },
];

/** 4. ve 5. seviyeler ham nadir element ister (v0.5). */
export const NADIR_ELEMENT_GEREKSINIMI: Record<number, number> = { 4: 5, 5: 10 };
export const TEMEL_ARASTIRMA_YUVASI = 1;

// ---------- Askerî atılımlar ve atom bombası ----------

export const ATILIMLAR = [
  { id: 'drone', ad: "Saldırı Drone'u", etki: 'Saldırı gücü ×1,5' },
  { id: 'tank', ad: 'Savunma Tankı', etki: 'Savunma gücü ×1,5' },
  { id: 'motor', ad: 'Verimli Motor', etki: 'Ordunun petrol tüketimi -%50' },
] as const;
export const ATILIM_MALIYETI = 10; // işlenmiş nadir element

export const ATOM_BOMBASI = { uranyum: 50, gerekenUranyumSeviyesi: 5 } as const;

// ---------- Savaş ----------

export const SAVAS_BAHANESI_TUR = 5;
/** Petrolsüz ordu: güç -%50, bir eyaletten diğerine 3 tur (v0.4). */
export const PETROLSUZ = { gucCarpani: 0.5, hareketTuru: 3 } as const;
/** Yürüyen ordu her tur, her 50 bin asker için 1 petrol yakar (en az 1; taslak). */
export const ORDU_PETROL_BIN = 50;

// ---------- Oyun süresi ----------

export const OYUN_SURELERI = {
  // Eyalet şartı her sürede %30 (G25 ölçümü ve kullanıcı kararı: %50'ye kimse yaklaşamıyordu)
  'Hızlı': { tur: 100, eyaletOrani: 0.3, bagliligi: 50 },
  'Normal': { tur: 150, eyaletOrani: 0.3, bagliligi: 50 },
  'Uzun': { tur: 250, eyaletOrani: 0.3, bagliligi: 75 },
} as const;
export const BASLANGIC = { yil: 2000, ay: 1 } as const;
export const EN_FAZLA_BOT = 10;
