/**
 * İstihbarat (TASARIM 10, v0.6 rakip eyalet kartı): görünürlük, ajan yuvaları, üç görev, yakalanma.
 * Görünürlük farkı = senin İstihbarat seviyen − hedef ülkenin İstihbarat seviyesi.
 * Sayılar taslaktır (G25'te dengelenecek).
 */
import { HARITA } from '../veri/harita';
import type { OyunDurumu } from './durum';
import type { Rastgele } from './rastgele';
import type { TurBaglami } from './tur';
import { sinirla } from './sayi';
import { tek, TEKNOLOJI_ANAHTARLARI } from './teknoloji';
import { tutumDegistir } from './bot';

export type GorevTipi = 'koruma' | 'karisiklik' | 'teknoloji';

export interface AjanGorevi {
  id: number;
  sahip: string;
  tip: GorevTipi;
  /** CounterSpy ve karışıklık: eyalet */
  eyalet?: number;
  /** Teknoloji çal: ülke */
  ulke?: string;
  kalanTur: number;
}

export interface IstihbaratKaydi { tur: number; metin: string; yakalandi: boolean }

export const GOREV_BILGISI: Record<GorevTipi, { ad: string; aciklama: string }> = {
  koruma: { ad: 'CounterSpy', aciklama: 'Kendi eyaletine. Bağlılık, mutluluk ve güvenlik artar; rakip ajanları yakalar.' },
  karisiklik: { ad: 'Karışıklık çıkar', aciklama: 'Rakip eyalete. Mutluluk ve güvenlik düşer, isyan riski artar.' },
  teknoloji: { ad: 'Teknoloji çal', aciklama: 'Rakip ülkeye. Görev sonunda, senden ileride olduğu bir teknolojinin bir seviyesini kazanırsın.' },
};

/** Görev süresi: 5 tur; Cep Telefonu her seviyede -%25 (en az 1) */
export const GOREV_SURESI = 5;
export const KORUMA = { mutluluk: 5, risk: -10, baglilik: 0.5, yakalama: 0.3 } as const;
export const KARISIKLIK = { mutluluk: -3, risk: 15 } as const;

/** Görünürlük eşikleri (fark ≥ eşik): ordu yaklaşık, ordu kesin + mutluluk, teknoloji, ajan faaliyetleri, stoklar */
export const GORUNURLUK = { yaklasikOrdu: -1, kesinOrdu: 0, teknoloji: 1, ajan: 2, stok: 3 } as const;

export const istihbaratSeviyesi = (d: OyunDurumu, ulke: string) => tek(d, ulke, 'istihbarat');

/** Görünürlük farkı: benim seviyem − onun seviyesi (kendi ülken ve özerk bölge her şeyi gösterir) */
export function gorunurlukFarki(d: OyunDurumu, ben: string, o: string | null): number {
  if (o === null || o === ben) return 99;
  return istihbaratSeviyesi(d, ben) - istihbaratSeviyesi(d, o);
}

/** Ordu büyüklüğü görünürlüğe göre: kesin, yaklaşık (~) ya da bilinmiyor (?) */
export function orduYazisi(d: OyunDurumu, ben: string, sahip: string, askerBin: number): string {
  const f = gorunurlukFarki(d, ben, sahip);
  if (f >= GORUNURLUK.kesinOrdu) return `${askerBin.toLocaleString('tr-TR')}B`;
  if (f >= GORUNURLUK.yaklasikOrdu) {
    const yuvar = askerBin < 20 ? 5 : askerBin < 200 ? 10 : 50;
    return `~${(Math.max(yuvar, Math.round(askerBin / yuvar) * yuvar)).toLocaleString('tr-TR')}B`;
  }
  return '?';
}

/** Ajan yuvası: 1 + İstihbarat seviyesi */
export const ajanYuvasi = (d: OyunDurumu, ulke: string) => 1 + istihbaratSeviyesi(d, ulke);

export const gorevSuresi = (d: OyunDurumu, ulke: string) =>
  Math.max(1, Math.round(GOREV_SURESI * (1 - 0.25 * tek(d, ulke, 'refah/Cep Telefonu'))));

const korumaVar = (d: OyunDurumu, eyalet: number) => d.gorevler.some(g => g.tip === 'koruma' && g.eyalet === eyalet);
const ulkedeKorumaVar = (d: OyunDurumu, ulke: string) => d.gorevler.some(g => g.tip === 'koruma' && g.sahip === ulke);
export const karisiklikVar = (d: OyunDurumu, eyalet: number) => d.gorevler.some(g => g.tip === 'karisiklik' && g.eyalet === eyalet);
/** Bu eyalette sahibinin CounterSpy görevi var mı (toplum.ts kullanır) */
export const eyalettekiKoruma = (d: OyunDurumu, eyalet: number) =>
  d.gorevler.some(g => g.tip === 'koruma' && g.eyalet === eyalet && g.sahip === d.eyaletler[eyalet].sahip);

/** Saldırı görevinin her tur yakalanma ihtimali */
export function yakalanmaSansi(d: OyunDurumu, g: AjanGorevi): number {
  const hedef = g.tip === 'teknoloji' ? g.ulke! : d.eyaletler[g.eyalet!].sahip;
  if (!hedef) return 0;
  const fark = istihbaratSeviyesi(d, hedef) - istihbaratSeviyesi(d, g.sahip);
  const koruma = g.tip === 'teknoloji' ? ulkedeKorumaVar(d, hedef) : korumaVar(d, g.eyalet!);
  return sinirla(0.1 + 0.08 * fark + (koruma ? KORUMA.yakalama : 0), 0.03, 0.9);
}

export function gorevBaslat(d: OyunDurumu, ulke: string, tip: GorevTipi, hedef: number | string): AjanGorevi {
  const aktif = d.gorevler.filter(g => g.sahip === ulke).length;
  if (aktif >= ajanYuvasi(d, ulke)) throw new Error('Boş ajan yuvası yok');
  const g: AjanGorevi = { id: d.sonrakiGorevId, sahip: ulke, tip, kalanTur: gorevSuresi(d, ulke) };
  if (tip === 'teknoloji') {
    const u = String(hedef);
    if (u === ulke || !d.ulkeler[u]?.hayatta) throw new Error('Geçersiz hedef ülke');
    if (!caliabilecekler(d, ulke, u).length) throw new Error('Bu ülke hiçbir teknolojide senden ileride değil');
    g.ulke = u;
  } else {
    const e = d.eyaletler[Number(hedef)];
    if (!e) throw new Error('Geçersiz eyalet');
    if (tip === 'koruma' && e.sahip !== ulke) throw new Error('CounterSpy sadece kendi eyaletine');
    if (tip === 'karisiklik' && (e.sahip === ulke || e.sahip === null)) throw new Error('Karışıklık rakip bir ülkenin eyaletine');
    if (d.gorevler.some(x => x.sahip === ulke && x.tip === tip && x.eyalet === e.id)) throw new Error('Bu eyalette zaten aynı görev var');
    g.eyalet = e.id;
  }
  d.sonrakiGorevId++;
  d.gorevler.push(g);
  return g;
}

export function gorevIptal(d: OyunDurumu, ulke: string, id: number): void {
  if (!d.gorevler.some(g => g.id === id && g.sahip === ulke)) throw new Error('Böyle bir görevin yok');
  d.gorevler = d.gorevler.filter(g => g.id !== id);
}

/** Hedefin senden ileride olduğu teknolojiler */
export const caliabilecekler = (d: OyunDurumu, ben: string, hedef: string) =>
  TEKNOLOJI_ANAHTARLARI.filter(k => tek(d, hedef, k) > tek(d, ben, k));

function kaydet(d: OyunDurumu, metin: string, yakalandi: boolean): void {
  d.istihbaratKaydi.unshift({ tur: d.tur, metin, yakalandi });
  d.istihbaratKaydi.length = Math.min(d.istihbaratKaydi.length, 12);
}

function teknolojiCal(d: OyunDurumu, g: AjanGorevi, r: Rastgele): string | null {
  const secenek = caliabilecekler(d, g.sahip, g.ulke!);
  if (!secenek.length) return null;
  const k = r.sec(secenek);
  const u = d.ulkeler[g.sahip];
  u.teknoloji[k] = (u.teknoloji[k] ?? 0) + 1;
  delete u.arastirmaIlerlemesi[k];
  const i = u.arastirmaSirasi.indexOf(k);
  if (i >= 0) u.arastirmaSirasi.splice(i, 1);
  return k;
}

/** Tur aşaması (Ajan görevleri): etkiler, yakalanma, süre ve sonuçlar */
export function istihbaratAsamasi({ d, r, rapor }: TurBaglami): void {
  for (const g of [...d.gorevler]) {
    if (!d.ulkeler[g.sahip]?.hayatta) { d.gorevler = d.gorevler.filter(x => x !== g); continue; }
    const benim = g.sahip === d.oyuncu;
    const hedefUlke = g.tip === 'teknoloji' ? g.ulke! : d.eyaletler[g.eyalet!].sahip;
    const yer = g.eyalet !== undefined ? HARITA.eyaletler[g.eyalet].ad : HARITA.ulkeler[g.ulke!].ad;
    if (g.tip !== 'koruma') {
      if (!hedefUlke || hedefUlke === g.sahip) { d.gorevler = d.gorevler.filter(x => x !== g); continue; }
      if (r.olur(yakalanmaSansi(d, g))) {
        d.gorevler = d.gorevler.filter(x => x !== g);
        const metin = `${HARITA.ulkeler[g.sahip].ad} ajanı ${yer} hedefinde ${GOREV_BILGISI[g.tip].ad.toLocaleLowerCase('tr')} görevinde yakalandı.`;
        if (benim || hedefUlke === d.oyuncu) { rapor('uyari', metin); kaydet(d, metin, true); }
        if (benim) tutumDegistir(d, hedefUlke, -15);
        continue;
      }
      if (g.tip === 'karisiklik') {
        const e = d.eyaletler[g.eyalet!];
        e.mutluluk = sinirla(e.mutluluk + KARISIKLIK.mutluluk, 0, 100);
        if (hedefUlke === d.oyuncu) {
          const kim = gorunurlukFarki(d, d.oyuncu, g.sahip) >= GORUNURLUK.ajan ? `${HARITA.ulkeler[g.sahip].ad} ajanları` : 'Kaynağı bilinmeyen sabotaj';
          const metin = `${kim}: ${yer} mutluluk ${KARISIKLIK.mutluluk}.`;
          rapor('uyari', metin); kaydet(d, metin, false);
        }
      }
    }
    g.kalanTur -= 1;
    if (g.kalanTur > 0) continue;
    d.gorevler = d.gorevler.filter(x => x !== g);
    if (g.tip === 'teknoloji') {
      const k = teknolojiCal(d, g, r);
      if (benim) rapor(k ? 'bilgi' : 'uyari', k ? `Ajanlar ${yer} ülkesinden teknoloji çaldı: ${k} bir seviye arttı.` : `${yer} ülkesinden çalınacak teknoloji kalmadı.`);
    } else if (benim) {
      rapor('bilgi', `${GOREV_BILGISI[g.tip].ad} görevi bitti: ${yer}.`);
    }
  }
}
