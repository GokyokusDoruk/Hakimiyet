/**
 * Tur motoru. "Turu Bitir" tasarımdaki sırayla (TASARIM 12) aşamaları çalıştırır.
 * Giren durum değiştirilmez; yeni durum döner. Aşamaların içi ilgili görevlerde dolacak.
 */
import { HARITA } from '../veri/harita';
import { OYUN_SURELERI } from '../veri/tablolar';
import { yuvarla } from './sayi';
import { Rastgele } from './rastgele';
import { ekonomiAsamasi } from './ekonomi';
import { enerjiAsamasi } from './enerji';
import { gidaAsamasi } from './gida';
import { askereAlmaAsamasi, hareketAsamasi } from './ordu';
import { isyanAsamasi, toplumAsamasi } from './toplum';
import { arastirmaAsamasi } from './teknoloji';
import { ticaretAsamasi } from './ticaret';
import { istihbaratAsamasi } from './istihbarat';
import { botAsamasi } from './bot';
import { insaatAsamasi } from './insaat';
import { uretimAsamasi } from './uretim';
import { turTarihi, type OyunDurumu, type RaporSatiri } from './durum';

export interface TurBaglami {
  d: OyunDurumu;
  r: Rastgele;
  rapor: (tip: RaporSatiri['tip'], metin: string) => void;
}

export interface Asama {
  ad: string;
  /** Bu aşamayı dolduracak görev */
  gorev: string;
  calistir: (b: TurBaglami) => void;
}

const bos = () => {};

/** Kaybetme ve kazanma kontrolü (G21'de bağlılık şartı ve Hâkimiyet Puanı eklenecek). */
function sonKontrol({ d, rapor }: TurBaglami): void {
  for (const u of Object.values(d.ulkeler)) {
    if (u.hayatta && d.eyaletler[u.baskent].sahip !== u.anahtar) {
      u.hayatta = false;
      rapor('savas', `${HARITA.ulkeler[u.anahtar].ad} başkentini kaybetti.`);
    }
  }
  if (!d.ulkeler[d.oyuncu].hayatta) {
    d.sonuc = { tur: d.tur, kazanan: null, neden: 'baskentDustu' };
    return;
  }
  const kural = OYUN_SURELERI[d.sure];
  const sahip = d.eyaletler.filter(e => e.sahip === d.oyuncu).length;
  if (sahip >= yuvarla(d.eyaletler.length * kural.eyaletOrani)) {
    d.sonuc = { tur: d.tur, kazanan: d.oyuncu, neden: 'fetih' };
  } else if (d.tur >= kural.tur) {
    d.sonuc = { tur: d.tur, kazanan: null, neden: 'sure' };
  }
}

export const ASAMALAR: Asama[] = [
  { ad: 'Bot emirleri', gorev: 'G20', calistir: b => botAsamasi(b) },
  { ad: 'Ticaret teslimatları', gorev: 'G18', calistir: b => ticaretAsamasi(b) },
  // Yürüyüş ve petrol (G11), çarpışma ve fetih (G12).
  { ad: 'Ordu hareketleri ve savaşlar', gorev: 'G11–G12', calistir: b => hareketAsamasi(b) },
  { ad: 'Toprak değişimleri ve komşuluklar', gorev: 'G12', calistir: bos },
  // Enerji dağıtımı (G10), üretim (G8), gıda ve nüfus (G9), en son bakımlar (G7).
  { ad: 'Üretim ve tüketim', gorev: 'G7–G10', calistir: b => { enerjiAsamasi(b); uretimAsamasi(b); gidaAsamasi(b); ekonomiAsamasi(b); } },
  { ad: 'Ordu artışı', gorev: 'G11', calistir: b => askereAlmaAsamasi(b) },
  { ad: 'Refah, mutluluk, güvenlik, bağlılık', gorev: 'G13', calistir: b => toplumAsamasi(b) },
  { ad: 'İsyan kontrolü ve yayılması', gorev: 'G13', calistir: b => isyanAsamasi(b) },
  { ad: 'Ajan görevleri', gorev: 'G19', calistir: b => istihbaratAsamasi(b) },
  { ad: 'Bina sıraları ve araştırma', gorev: 'G8, G15', calistir: b => { insaatAsamasi(b); arastirmaAsamasi(b); } },
  { ad: 'Kazanma ve kaybetme kontrolü', gorev: 'G21', calistir: sonKontrol },
];

export function turuBitir(onceki: OyunDurumu, asamalar: Asama[] = ASAMALAR): OyunDurumu {
  if (onceki.sonuc) throw new Error('Oyun bitti, tur ilerletilemez');
  const d = structuredClone(onceki);
  const r = new Rastgele(d.rastgele);
  d.tur += 1;
  d.rapor = [];
  const b: TurBaglami = { d, r, rapor: (tip, metin) => d.rapor.push({ tur: d.tur, tip, metin }) };
  for (const a of asamalar) {
    a.calistir(b);
    if (d.sonuc) break;
  }
  d.rastgele = r.durum;
  if (d.rapor.length === 0) d.rapor.push({ tur: d.tur, tip: 'bilgi', metin: `${turTarihi(onceki.tur).metin} sakin geçti.` });
  return d;
}
