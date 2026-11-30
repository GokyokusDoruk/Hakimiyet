/**
 * Oyun durumu: oyunun bütün değişken bilgisi tek, düz (JSON'a çevrilebilir) bir nesnede.
 * Kurallar bu nesneyi okuyup yenisini üretir; arayüz sadece okur.
 */
import { HARITA } from '../veri/harita';
import { OYNANABILIR } from '../veri/ulkeler';
import {
  BASLANGIC_BINALARI, baskentEyaleti, baslangicOrdusuBin, baslangicStoku, eyaletNufuslariBin, type Stok,
} from '../veri/baslangic';
import { BASLANGIC, OYUN_SURELERI, type YonetimSekli } from '../veri/tablolar';
import { baslangicCiftlikleri } from './gida';
import { baslangicEnerjisi } from './enerji';
import { Rastgele, tohumOf } from './rastgele';
import { botSec, botTipleri, type BotTipi } from './bot';
import type { Anlasma } from './ticaret';
import type { AjanGorevi, IstihbaratKaydi } from './istihbarat';

export const DURUM_SURUMU = 1;

export type OyunSuresi = keyof typeof OYUN_SURELERI;
export type UlkeRolu = 'oyuncu' | 'bot' | 'pasif';
/** Fethedilmiş eyalette asimilasyon politikası (TASARIM 4.3) */
export type Politika = 'hosgoru' | 'baski' | 'iskan';

export interface UlkeDurumu {
  anahtar: string;
  rol: UlkeRolu;
  /** Ülke hâlâ oyunda mı (başkenti düşünce false) */
  hayatta: boolean;
  baskent: number;
  stok: Stok;
  yonetim: YonetimSekli;
  /** Yönetim şeklinin yeniden değiştirilebileceği tur */
  yonetimKilidiBitis: number;
  /** Teknoloji seviyeleri: dal id'si ya da "dal/altDal" → seviye */
  teknoloji: Record<string, number>;
  arastirmaSirasi: string[];
  /** Başlamış araştırmaların ilerlemesi (tur puanı; seviye süresine ulaşınca biter) */
  arastirmaIlerlemesi: Record<string, number>;
  /** Savaşta olduğu ülkeler */
  savaslar: string[];
  /** Hazırlanan savaş bahaneleri: hedef ülke → bahanenin hazır olacağı tur */
  bahaneler: Record<string, number>;
  atilimlar: string[];
  /** Petrol stoğunun her tur en fazla yüzde kaçı enerjiye çevrilebilir (0–100, kalanı orduya) */
  petrolEnerjiPayi: number;
  /** Başkentte toplanan, henüz orduya katılmamış yeni askerler (bin; 10 bini bulunca ordu olur) */
  toplananAskerBin: number;
  /** Son tur yürüyen orduların petrol ihtiyacının karşılanan oranı (0–1) */
  petrolOrani: number;
  /** Elindeki atom bombası sayısı */
  atomBombasi: number;
  /** Botun tipi (sadece botlarda) */
  botTipi?: BotTipi;
  /** Botun oyuncuya tutumu (−100…100) */
  tutum: number;
}

export interface InsaatIsi {
  bina: string;
  /** Bitince ulaşılacak seviye */
  seviye: number;
  kalanTur: number;
  /** Ödenen inşaat malzemesi (sıradan çıkarılırsa iade edilir) */
  maliyet?: number;
}

export interface EyaletDurumu {
  id: number;
  /** Sahibi; null = özerk (isyan etmiş) eyalet */
  sahip: string | null;
  /** Eyaletin asıl (çekirdek) ülkesi */
  cekirdek: string;
  nufusBin: number;
  /** %0–100 */
  baglilik: number;
  /** %0–100 */
  mutluluk: number;
  /** VERGI_SEVIYELERI sırası */
  vergi: number;
  /** ASKERE_ALMA_SEVIYELERI sırası */
  askereAlma: number;
  binalar: Record<string, number>;
  insaatSirasi: InsaatIsi[];
  /** Oyuncunun seçimi: bu eyalete enerji verilsin mi */
  enerjiAcik: boolean;
  /** Bu tur enerjisi gerçekten karşılandı mı (dağıtımın sonucu) */
  enerjili: boolean;
  /** Bu eyaletten bugüne kadar askere alınan (bin kişi); askere alma hedefi buna göre hesaplanır */
  alinanAskerBin: number;
  /** Fethedilmiş eyalette asimilasyon politikası (çekirdek toprakta etkisiz) */
  politika: Politika;
}

export interface Ordu {
  id: number;
  sahip: string;
  eyalet: number;
  askerBin: number;
  /** Yürüyorsa gideceği eyaletler sırasıyla (ilki bir sonraki adım) */
  rota?: number[];
  /** Bir sonraki eyalete doğru ilerleme, üçte bir birimle (3 = vardı) */
  ilerleme?: number;
}

export interface RaporSatiri {
  tur: number;
  tip: 'bilgi' | 'savas' | 'ekonomi' | 'uyari';
  metin: string;
}

export interface OyunSonu {
  tur: number;
  kazanan: string | null;
  /** fetih: kazanma şartı sağlandı; puan: süre doldu, en yüksek Hâkimiyet Puanı kazandı */
  neden: 'fetih' | 'puan' | 'baskentDustu';
  /** İlk 5'in Hâkimiyet Puanı */
  siralama: { ulke: string; puan: number }[];
}

export interface OyunDurumu {
  surum: number;
  /** 0'dan başlar; 0 = Ocak 2000 */
  tur: number;
  sure: OyunSuresi;
  oyuncu: string;
  /** Rastgele sayı üretecinin durumu */
  rastgele: number;
  ulkeler: Record<string, UlkeDurumu>;
  eyaletler: EyaletDurumu[];
  ordular: Ordu[];
  sonrakiOrduId: number;
  /** Düzenli ticaret anlaşmaları */
  anlasmalar: Anlasma[];
  sonrakiAnlasmaId: number;
  /** Ajan görevleri (bütün ülkelerin) */
  gorevler: AjanGorevi[];
  sonrakiGorevId: number;
  /** Oyuncunun gördüğü son istihbarat olayları (yakalanan ve bilinmeyen operasyonlar) */
  istihbaratKaydi: IstihbaratKaydi[];
  /** Dünya gerginliğine olayların (atom bombası gibi) eklediği kalıcı puan */
  gerginlikEk: number;
  /** Kazanmaya yaklaştığı ilan edilen ülkeler (bir kez ilan edilir) */
  ilanEdilenler: string[];
  /** Son turun raporu (tur başında gösterilir) */
  rapor: RaporSatiri[];
  sonuc: OyunSonu | null;
}

export interface YeniOyunAyarlari {
  oyuncu: string;
  sure?: OyunSuresi;
  /** Verilmezse oyuncu ülkesinden türetilir */
  tohum?: number;
  /** Bot sayısı (en fazla 10). Verilmezse 0: diğer herkes pasif (testler için) */
  botSayisi?: number;
  /** Denge simülasyonu: oyuncu ülkesini de bot oynatır (Dengeli, ticaret seven) */
  oyuncuBot?: boolean;
}

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

export function turTarihi(tur: number): { yil: number; ay: number; metin: string } {
  const toplamAy = BASLANGIC.ay - 1 + tur;
  const yil = BASLANGIC.yil + Math.floor(toplamAy / 12);
  const ay = (toplamAy % 12) + 1;
  return { yil, ay, metin: `${AYLAR[ay - 1]} ${yil}` };
}

function yeniUlke(anahtar: string, rol: UlkeRolu, baskent: number): UlkeDurumu {
  return {
    anahtar, rol, hayatta: true, baskent, stok: baslangicStoku(anahtar), yonetim: 'Nötr', yonetimKilidiBitis: 0,
    teknoloji: {}, arastirmaSirasi: [], arastirmaIlerlemesi: {}, savaslar: [], bahaneler: {}, atilimlar: [], petrolEnerjiPayi: 0, toplananAskerBin: 0, petrolOrani: 1, atomBombasi: 0, tutum: 0,
  };
}

export function yeniOyun(ayarlar: YeniOyunAyarlari): OyunDurumu {
  const { oyuncu, sure = 'Normal' } = ayarlar;
  if (!OYNANABILIR[oyuncu]) throw new Error(`Oynanabilir ülke değil: ${oyuncu}`);

  const nufus = new Map<number, number>();
  for (const ulke of Object.keys(HARITA.ulkeler)) for (const [id, n] of eyaletNufuslariBin(ulke)) nufus.set(id, n);

  const ulkeler: Record<string, UlkeDurumu> = {};
  for (const anahtar of Object.keys(HARITA.ulkeler)) {
    const oynanabilir = anahtar in OYNANABILIR;
    const baskent = oynanabilir ? baskentEyaleti(anahtar).id : HARITA.eyaletler.find(e => e.ulke === anahtar)!.id;
    ulkeler[anahtar] = yeniUlke(anahtar, anahtar === oyuncu ? 'oyuncu' : 'pasif', baskent);
  }
  // Botlar: oyuncuya yakın ve kalabalık ülkeler; tipleri tohumla belirlenir (oyunun zarını etkilemez)
  const botlar = botSec(oyuncu, ayarlar.botSayisi ?? 0);
  const tipler = botTipleri(botlar, new Rastgele((ayarlar.tohum ?? tohumOf(oyuncu)) ^ 0x9e3779b9));
  for (const b of botlar) { ulkeler[b].rol = 'bot'; ulkeler[b].botTipi = tipler[b]; }
  if (ayarlar.oyuncuBot) { ulkeler[oyuncu].rol = 'bot'; ulkeler[oyuncu].botTipi = { savas: 'Dengeli', ticaret: true }; }

  const eyaletler: EyaletDurumu[] = HARITA.eyaletler.map(e => ({
    id: e.id, sahip: e.ulke, cekirdek: e.ulke, nufusBin: nufus.get(e.id) ?? 0, baglilik: 100, mutluluk: 60,
    vergi: 2, askereAlma: 1, binalar: { ...BASLANGIC_BINALARI }, insaatSirasi: [], enerjiAcik: true, enerjili: true, alinanAskerBin: 0, politika: 'hosgoru',
  }));

  // Kalabalık ülkeler kıtlıkla başlamasın (G9)
  for (const ulke of Object.keys(HARITA.ulkeler)) {
    const benim = eyaletler.filter(e => e.sahip === ulke);
    baslangicCiftlikleri(benim);
    baslangicEnerjisi(benim, ulkeler[ulke].baskent); // G10: her ülke enerjisi yetecek kadar rüzgar ve barajla başlar
  }

  // Başlangıç ordusu (nüfusun binde 4'ü) eyaletlerden alınmış sayılır; askere alma hedefi bunu bilir
  for (const e of eyaletler) if (e.sahip !== null && e.sahip in OYNANABILIR) e.alinanAskerBin = Math.round(e.nufusBin * 0.004);

  const ordular: Ordu[] = [];
  let sonrakiOrduId = 1;
  for (const anahtar of Object.keys(OYNANABILIR)) {
    const askerBin = baslangicOrdusuBin(anahtar);
    if (askerBin > 0) ordular.push({ id: sonrakiOrduId++, sahip: anahtar, eyalet: ulkeler[anahtar].baskent, askerBin });
  }

  return {
    surum: DURUM_SURUMU, tur: 0, sure, oyuncu, rastgele: ayarlar.tohum ?? tohumOf(oyuncu),
    ulkeler, eyaletler, ordular, sonrakiOrduId, anlasmalar: [], sonrakiAnlasmaId: 1, gorevler: [], sonrakiGorevId: 1, istihbaratKaydi: [], gerginlikEk: 0, ilanEdilenler: [],
    rapor: [{ tur: 0, tip: 'bilgi', metin: `${turTarihi(0).metin}: ${HARITA.ulkeler[oyuncu].ad} yönetimi devraldın.` }],
    sonuc: null,
  };
}

export const eyaletlerinden = (d: OyunDurumu, ulke: string) => d.eyaletler.filter(e => e.sahip === ulke);
