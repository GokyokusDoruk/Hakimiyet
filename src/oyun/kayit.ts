/**
 * Kayıt ve yükleme (TASARIM 1: her tur sonunda otomatik kayıt). Oyun durumu JSON'a çevrilebilir olduğu için
 * olduğu gibi saklanır; rastgele üretecin durumu da içinde olduğundan yüklenen oyun aynı şekilde devam eder.
 * Depo soyuttur: tarayıcıda localStorage, testlerde bellek, mobilde ileride Capacitor Preferences.
 */
import { DURUM_SURUMU, type OyunDurumu } from './durum';

export interface KayitDeposu {
  oku(anahtar: string): string | null;
  yaz(anahtar: string, deger: string): void;
  sil(anahtar: string): void;
}

export const KAYIT_ANAHTARI = 'hakimiyet.kayit';

export interface Kayit { surum: number; kayitZamani: string; durum: OyunDurumu }

export interface KayitOzeti { oyuncu: string; tur: number; sure: OyunDurumu['sure']; kayitZamani: string; bitti: boolean }

/** Bellekte tutan depo (testler için) */
export function bellekDeposu(): KayitDeposu {
  const m = new Map<string, string>();
  return { oku: a => m.get(a) ?? null, yaz: (a, v) => { m.set(a, v); }, sil: a => { m.delete(a); } };
}

/** Tarayıcı deposu; localStorage yoksa (ya da kapalıysa) null */
export function tarayiciDeposu(): KayitDeposu | null {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    return { oku: a => s.getItem(a), yaz: (a, v) => s.setItem(a, v), sil: a => s.removeItem(a) };
  } catch {
    return null;
  }
}

export function kaydet(depo: KayitDeposu, d: OyunDurumu, zaman = new Date()): void {
  const kayit: Kayit = { surum: DURUM_SURUMU, kayitZamani: zaman.toISOString(), durum: d };
  depo.yaz(KAYIT_ANAHTARI, JSON.stringify(kayit));
}

export type YuklemeSonucu = { durum: OyunDurumu; kayitZamani: string } | { hata: string } | null;

/** Kaydı okur. Kayıt yoksa null; bozuk ya da eski sürümse hata. */
export function yukle(depo: KayitDeposu): YuklemeSonucu {
  const ham = depo.oku(KAYIT_ANAHTARI);
  if (ham === null) return null;
  let kayit: Partial<Kayit>;
  try { kayit = JSON.parse(ham) as Partial<Kayit>; } catch { return { hata: 'Kayıt dosyası bozuk' }; }
  if (kayit.surum !== DURUM_SURUMU || !kayit.durum) return { hata: `Kayıt bu sürümle uyumlu değil (kayıt sürümü ${kayit.surum ?? '?'}, oyun ${DURUM_SURUMU})` };
  const d = kayit.durum;
  if (typeof d.tur !== 'number' || !d.ulkeler?.[d.oyuncu] || !Array.isArray(d.eyaletler)) return { hata: 'Kayıt eksik' };
  return { durum: d, kayitZamani: kayit.kayitZamani ?? '' };
}

/** Menüde göstermek için kaydın özeti (G23) */
export function kayitOzeti(depo: KayitDeposu): KayitOzeti | null {
  const y = yukle(depo);
  if (!y || 'hata' in y) return null;
  return { oyuncu: y.durum.oyuncu, tur: y.durum.tur, sure: y.durum.sure, kayitZamani: y.kayitZamani, bitti: !!y.durum.sonuc };
}

export function kayitSil(depo: KayitDeposu): void {
  depo.sil(KAYIT_ANAHTARI);
}
