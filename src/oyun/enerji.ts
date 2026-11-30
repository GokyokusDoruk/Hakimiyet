/**
 * Enerji (TASARIM 5.3, v0.4, v0.6): eyalet eyalet ihtiyaç, ülke geneli üretim ve dağıtım.
 * Rüzgar ve baraj bedava üretir; doğalgaz rafinerisi, nükleer santral ve (sürgüyle) petrol yakıt yakar.
 * Yakıt sadece ihtiyaç kadar yakılır. Fazla enerji depolanamaz (satışı G18'de).
 * Enerji yetmezse önce başkent, sonra binası olan eyaletler beslenir.
 */
import { BINA_ENERJI_IHTIYACI, ENERJI_TEMEL_KISI_BIN, ENERJI_URETIMI, PETROL_ENERJISI, type Kaynak } from '../veri/tablolar';
import type { Stok } from '../veri/baslangic';
import type { EyaletDurumu, OyunDurumu } from './durum';
import type { TurBaglami } from './tur';
import { yuvarla } from './sayi';

/** Eyaletin temel enerji ihtiyacı (nüfustan): her 10 milyon kişi için 1, en az 1. */
export function temelEnerjiIhtiyaci(e: EyaletDurumu): number {
  return e.nufusBin > 0 ? Math.max(1, yuvarla(e.nufusBin / ENERJI_TEMEL_KISI_BIN)) : 0;
}

/** Eyaletin enerji ihtiyacı = temel + binalar (seviye başına). */
export function enerjiIhtiyaci(e: EyaletDurumu): number {
  let bina = 0;
  for (const [id, seviye] of Object.entries(e.binalar)) bina += (BINA_ENERJI_IHTIYACI[id] ?? 0) * seviye;
  return temelEnerjiIhtiyaci(e) + bina;
}

export interface EnerjiKaynagi {
  ad: string;
  /** Bu kaynaktan alınabilecek en fazla enerji */
  kapasite: number;
  /** Bu turda kullanılan enerji */
  kullanilan: number;
  yakit?: Kaynak;
  /** 1 yakıttan çıkan enerji */
  enerjiBasina?: number;
  /** Yakılan yakıt */
  yakilan: number;
}

export interface EnerjiPlani {
  kaynaklar: EnerjiKaynagi[];
  kapasite: number;
  /** Enerjisi açık eyaletlerin toplam ihtiyacı */
  ihtiyac: number;
  /** Karşılanan ihtiyaç */
  karsilanan: number;
  /** Enerjisi karşılanan eyaletler */
  enerjili: Set<number>;
}

/**
 * Ülkenin bu turki enerji dağıtımını hesaplar. Durumu değiştirmez.
 * Kapasite: rüzgar + baraj + yakıtın yettiği kadar rafineri/santral + petrol payı.
 */
export function enerjiPlanla(d: OyunDurumu, ulke: string, stok: Stok = d.ulkeler[ulke].stok): EnerjiPlani {
  const benim = d.eyaletler.filter(e => e.sahip === ulke);
  const seviye = (bina: string) => benim.reduce((s, e) => s + (e.binalar[bina] ?? 0), 0);

  const bedava = ENERJI_URETIMI.ruzgar.enerji * seviye('ruzgar') + ENERJI_URETIMI.baraj.enerji * seviye('baraj');
  const kaynaklar: EnerjiKaynagi[] = [{ ad: 'Rüzgar ve baraj', kapasite: bedava, kullanilan: 0, yakilan: 0 }];
  const yakitli: [string, string][] = [['dogalgazRafinerisi', 'Doğalgaz rafinerisi'], ['nukleerSantral', 'Nükleer santral']];
  for (const [bina, ad] of yakitli) {
    const t = ENERJI_URETIMI[bina];
    const sv = seviye(bina);
    if (!sv) continue;
    const enerjiBasina = t.enerji / t.yakitMiktari!;
    const yakit = Math.min(sv * t.yakitMiktari!, stok[t.yakit!] ?? 0);
    kaynaklar.push({ ad, kapasite: yakit * enerjiBasina, kullanilan: 0, yakit: t.yakit, enerjiBasina, yakilan: 0 });
  }
  const petrol = Math.floor(((stok['Petrol'] ?? 0) * d.ulkeler[ulke].petrolEnerjiPayi) / 100);
  if (petrol > 0) kaynaklar.push({ ad: 'Petrol', kapasite: petrol * PETROL_ENERJISI, kullanilan: 0, yakit: 'Petrol', enerjiBasina: PETROL_ENERJISI, yakilan: 0 });
  const kapasite = kaynaklar.reduce((s, k) => s + k.kapasite, 0);

  // Öncelik: başkent, sonra binaları çok enerji isteyen, sonra kimliğe göre
  const baskent = d.ulkeler[ulke].baskent;
  const acik = benim.filter(e => e.enerjiAcik).map(e => ({ e, ihtiyac: enerjiIhtiyaci(e), bina: enerjiIhtiyaci(e) - temelEnerjiIhtiyaci(e) }));
  acik.sort((a, b) => Number(b.e.id === baskent) - Number(a.e.id === baskent) || b.bina - a.bina || a.e.id - b.e.id);
  let kalan = kapasite, karsilanan = 0;
  const enerjili = new Set<number>();
  for (const { e, ihtiyac } of acik) {
    if (ihtiyac > kalan) continue;
    kalan -= ihtiyac;
    karsilanan += ihtiyac;
    enerjili.add(e.id);
  }

  // Kullanılan enerji önce bedava kaynaktan, sonra yakıtlardan karşılanır; yakıt tam birim yakılır
  let gereken = karsilanan;
  for (const k of kaynaklar) {
    k.kullanilan = Math.min(gereken, k.kapasite);
    gereken -= k.kullanilan;
    if (k.enerjiBasina) k.yakilan = Math.ceil(k.kullanilan / k.enerjiBasina);
  }
  return { kaynaklar, kapasite, ihtiyac: acik.reduce((s, x) => s + x.ihtiyac, 0), karsilanan, enerjili };
}

/** Planı eyaletlere yazar. Oyuncu enerjiyi açıp kapatınca ekran hemen güncellensin diye de çağrılır. */
export function enerjiyiUygula(d: OyunDurumu, ulke: string, plan = enerjiPlanla(d, ulke)): EnerjiPlani {
  for (const e of d.eyaletler) if (e.sahip === ulke) e.enerjili = plan.enerjili.has(e.id);
  return plan;
}

/** Oyuncu bir eyaletin enerjisini açar ya da keser. */
export function enerjiAyarla(d: OyunDurumu, ulke: string, eyalet: number, acik: boolean): void {
  const e = d.eyaletler[eyalet];
  if (!e || e.sahip !== ulke) throw new Error('Bu eyalet senin değil');
  e.enerjiAcik = acik;
  enerjiyiUygula(d, ulke);
}

/** Petrolün enerjiye ayrılan payı (%0–100). */
export function petrolPayiAyarla(d: OyunDurumu, ulke: string, pay: number): void {
  if (!Number.isInteger(pay) || pay < 0 || pay > 100) throw new Error(`Geçersiz pay: ${pay}`);
  d.ulkeler[ulke].petrolEnerjiPayi = pay;
  enerjiyiUygula(d, ulke);
}

/**
 * Başlangıçta her ülkenin temel ihtiyacı karşılansın: başkentten ve en kalabalık eyaletten başlayarak
 * rüzgar türbini (en fazla 5), yetmezse baraj (en fazla 5) seviyesi eklenir.
 */
export function baslangicEnerjisi(eyaletler: EyaletDurumu[], baskent: number): void {
  const ihtiyac = eyaletler.reduce((s, e) => s + enerjiIhtiyaci(e), 0);
  const uretim = () => eyaletler.reduce((s, e) =>
    s + ENERJI_URETIMI.ruzgar.enerji * (e.binalar.ruzgar ?? 0) + ENERJI_URETIMI.baraj.enerji * (e.binalar.baraj ?? 0), 0);
  const sira = [...eyaletler].sort((a, b) => Number(b.id === baskent) - Number(a.id === baskent) || b.nufusBin - a.nufusBin);
  for (const bina of ['ruzgar', 'baraj'] as const) {
    for (let adim = 0; adim < 5 && uretim() < ihtiyac; adim++) {
      for (const e of sira) {
        if (uretim() >= ihtiyac) break;
        if ((e.binalar[bina] ?? 0) < 5) e.binalar[bina] = (e.binalar[bina] ?? 0) + 1;
      }
    }
  }
}

/** Tur aşaması: enerji dağıtılır ve yakıt yakılır (üretimden önce: fabrikalar bu sonuca göre çalışır). */
export function enerjiAsamasi({ d, rapor }: TurBaglami): void {
  for (const u of Object.values(d.ulkeler)) {
    if (!u.hayatta) continue;
    const plan = enerjiyiUygula(d, u.anahtar);
    for (const k of plan.kaynaklar) if (k.yakit && k.yakilan) u.stok[k.yakit] = (u.stok[k.yakit] ?? 0) - k.yakilan;
    if (u.anahtar !== d.oyuncu) continue;
    const karanlik = d.eyaletler.filter(e => e.sahip === u.anahtar && e.enerjiAcik && !e.enerjili).length;
    if (karanlik) rapor('uyari', `Enerji yetmedi: ${karanlik} eyalette enerji yok (ihtiyaç ${plan.ihtiyac}, üretim ${plan.kapasite}). Oradaki fabrikalar yarı hızda çalışır.`);
    const yakilan = plan.kaynaklar.filter(k => k.yakilan).map(k => `${k.yakilan} ${k.yakit}`);
    if (yakilan.length) rapor('ekonomi', `Enerji için yakılan: ${yakilan.join(', ')}.`);
  }
}
