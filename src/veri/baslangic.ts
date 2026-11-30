/**
 * Başlangıç değerleri (Ocak 2000): başkent eyaleti, eyalet nüfusları, stoklar, binalar, ordu.
 * Sayılar taslaktır; G25'te dengelenecek.
 */
import { yuvarla } from '../oyun/sayi';
import { HARITA, eyaletlerOf, type EyaletVerisi } from './harita';
import { OYNANABILIR } from './ulkeler';
import type { Kaynak } from './tablolar';

// ---------- Harita geometrisi ----------

const UST_ENLEM = 83;
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

/** Harita aracındaki Mercator izdüşümünün aynısı: boylam/enlem → harita koordinatı. */
export function izdusum(lon: number, lat: number): [number, number] {
  const s = HARITA.genislik / (2 * Math.PI);
  return [HARITA.genislik / 2 + s * (lon * Math.PI) / 180, s * (mercY(UST_ENLEM) - mercY(lat))];
}

/** SVG yolunu (yalnız M, L, Z) halkalara ayırır. */
export function halkalar(yol: string): [number, number][][] {
  const sonuc: [number, number][][] = [];
  for (const parca of yol.split('M').slice(1)) {
    const halka = parca.replace(/Z/g, '').split('L').map(n => n.split(',').map(Number) as [number, number]);
    sonuc.push(halka);
  }
  return sonuc;
}

/** Çift-tek kuralıyla nokta-çokgen testi. */
export function noktaIcinde(x: number, y: number, yol: string): boolean {
  let ic = false;
  for (const h of halkalar(yol)) {
    for (let i = 0, j = h.length - 1; i < h.length; j = i++) {
      const [xi, yi] = h[i], [xj, yj] = h[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ic = !ic;
    }
  }
  return ic;
}

const baskentOnbellek = new Map<string, EyaletVerisi>();

/** Başkentin bulunduğu eyalet; kıyı şeridi yüzünden bulunamazsa en yakın eyalet merkezi. */
export function baskentEyaleti(ulke: string): EyaletVerisi {
  const hazir = baskentOnbellek.get(ulke);
  if (hazir) return hazir;
  const u = OYNANABILIR[ulke];
  if (!u) throw new Error(`Oynanabilir ülke değil: ${ulke}`);
  const eyaletler = eyaletlerOf(ulke);
  const [x, y] = izdusum(u.baskent.lon, u.baskent.lat);
  const sonuc = eyaletler.find(e => noktaIcinde(x, y, e.yol))
    ?? eyaletler.reduce((a, b) => (Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b));
  baskentOnbellek.set(ulke, sonuc);
  return sonuc;
}

// ---------- Nüfus ----------

/** Oynanabilir olmayan ülkeler için kaba tahmin: km² başına 30 kişi. */
const TAHMINI_YOGUNLUK_BIN_KM2 = 0.03;

export function ulkeNufusuBin(ulke: string): number {
  return OYNANABILIR[ulke]?.nufusBin ?? Math.max(50, yuvarla(HARITA.ulkeler[ulke].km2 * TAHMINI_YOGUNLUK_BIN_KM2));
}

/**
 * Büyük ülkelerde eyaletlerin nüfus payı (göreli ağırlık, toplamı 100 olmak zorunda değil).
 * Tabloda olmayan ülkelerde eyaletler eşit pay alır, başkent ×1,5.
 */
export const NUFUS_PAYI: Record<string, Record<string, number>> = {
  'Turkey': { 'Marmara ve Ege': 45, 'İç Anadolu': 30, 'Doğu Anadolu': 25 },
  'Russia': {
    'Moskova': 22, 'Smolensk': 6, 'St. Petersburg': 8, 'Rostov': 10, 'Kuzey Kafkasya': 7, 'Volga': 9, 'Kazan': 10,
    'Ural': 10, 'Arhangelsk': 2, 'Komi': 1.5, 'Batı Sibirya': 4, 'Novosibirsk': 5, 'Krasnoyarsk': 2, 'İrkutsk': 2.5,
    'Uzak Doğu': 4, 'Yakutistan': 0.7, 'Kamçatka': 0.3, 'Evenkiya': 0.2, 'Taymır': 0.2, 'Magadan': 0.2, 'Çukotka': 0.1,
  },
  'China': {
    'Pekin': 25, 'Guangdong': 22, 'Siçuan': 18, 'Mançurya': 12, 'Yunnan': 10, 'Gansu': 5, 'İç Moğolistan': 4,
    'Sincan': 2.5, 'Tibet': 0.5,
  },
  'United States of America': {
    'Kuzeydoğu ABD': 22, 'Güneydoğu ABD': 22, 'Ortabatı': 20, 'Kaliforniya': 13, 'Teksas': 12, 'Dağlık Batı': 6,
    'Pasifik Kuzeybatı': 4, 'Alaska': 0.3,
  },
  'Canada': {
    'Ontario': 38, 'Quebec': 23, 'Britanya Kolumbiyası': 13, 'Alberta': 10, 'Atlantik Kanada': 7, 'Manitoba': 4,
    'Saskatchewan': 3.5, 'Labrador': 1, 'Yukon': 0.1, 'Kuzeybatı Toprakları': 0.1, 'Nunavut': 0.1, 'Mackenzie': 0.05,
    'Kutup Adaları': 0.02,
  },
  'Brazil': { 'Minas Gerais': 40, 'Bahia': 20, 'Rio Grande do Sul': 15, 'Pará': 8, 'Mato Grosso': 8, 'Amazonas': 5 },
  'Australia': {
    'Yeni Güney Galler': 33, 'Victoria': 26, 'Queensland': 19, 'Batı Avustralya': 10, 'Güney Avustralya': 8, 'Kuzey Bölgesi': 1,
  },
  'India': { 'Delhi': 25, 'Batı Bengal': 20, 'Maharaştra': 18, 'Karnataka': 17, 'Racastan': 12, 'Assam': 5 },
  'Kazakhstan': { 'Almatı': 35, 'Astana': 25, 'Karaganda': 25, 'Atırav': 15 },
  'Argentina': { 'Buenos Aires': 50, 'Córdoba': 25, 'Kuzey Arjantin': 20, 'Patagonya': 5 },
  'Algeria': { 'Cezayir': 45, 'Vahran': 40, 'Sahra': 10, 'Tamanrasset': 5 },
  'Mexico': { 'Meksiko': 50, 'Monterrey': 22, 'Yucatán': 18, 'Baja Kaliforniya': 10 },
  'Egypt': { 'Kahire': 75, 'Yukarı Mısır': 22, 'Batı Çölü': 3 },
  'Iran': { 'Tahran': 45, 'Fars': 30, 'Horasan': 25 },
  'Dem. Rep. Congo': { 'Kinşasa': 35, 'Kivu': 30, 'Katanga': 20, 'Kisangani': 15 },
  'Libya': { 'Batı Libya': 60, 'Kuzeydoğu Libya': 35, 'Güneydoğu Libya': 5 },
};
const BASKENT_AGIRLIGI = 1.5;

/**
 * Ülke nüfusunu eyaletlere dağıtır. Yuvarlama artığı en büyük paya eklenir;
 * toplam ülke nüfusuna eşittir.
 */
export function eyaletNufuslariBin(ulke: string): Map<number, number> {
  const eyaletler = eyaletlerOf(ulke);
  const toplam = ulkeNufusuBin(ulke);
  const baskent = OYNANABILIR[ulke] ? baskentEyaleti(ulke).id : -1;
  const tablo = NUFUS_PAYI[ulke];
  const agirlik = eyaletler.map(e => tablo?.[e.ad] ?? (e.id === baskent ? BASKENT_AGIRLIGI : 1));
  const agToplam = agirlik.reduce((a, b) => a + b, 0);
  const sonuc = new Map<number, number>();
  let dagitilan = 0;
  eyaletler.forEach((e, i) => { const n = yuvarla((toplam * agirlik[i]) / agToplam); sonuc.set(e.id, n); dagitilan += n; });
  const enBuyuk = eyaletler[agirlik.indexOf(Math.max(...agirlik))].id;
  sonuc.set(enBuyuk, sonuc.get(enBuyuk)! + toplam - dagitilan);
  return sonuc;
}

// ---------- Stok, bina, ordu ----------

export type Stok = Partial<Record<Kaynak, number>>;

export function baslangicStoku(ulke: string): Stok {
  const milyon = ulkeNufusuBin(ulke) / 1000;
  return {
    'Altın': yuvarla(500 + milyon * 10),
    'İnşaat Malzemeleri': 100,
    'Demir': 30,
    'Gıda': 50,
    'Petrol': 20,
  };
}

/** Her eyalet: Tarım 1, Hayvancılık 1, Karakol 1. Madensiz de her kaynaktan 1 üretilir (v0.6). */
export const BASLANGIC_BINALARI: Record<string, number> = { tarim: 1, hayvancilik: 1, karakol: 1 };

/** Başlangıç ordusu: nüfusun binde 4'ü (bin asker), başkentte. */
export function baslangicOrdusuBin(ulke: string): number {
  return yuvarla(ulkeNufusuBin(ulke) * 0.004);
}
