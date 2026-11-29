/**
 * Oyundaki bütün kaynak miktarları tam sayıdır (TASARIM v0.5).
 * Küsuratlı bir hesap en yakın tam sayıya yuvarlanır; tam ortadaysa yukarı.
 * Negatif sayılar da büyüklüğüne göre yuvarlanır (-2,5 → -3), böylece
 * gelir ve gider simetrik davranır.
 */
export function yuvarla(deger: number): number {
  if (!Number.isFinite(deger)) throw new Error(`Geçersiz sayı: ${deger}`);
  const isaret = deger < 0 ? -1 : 1;
  return isaret * Math.floor(Math.abs(deger) + 0.5) || 0;
}

/** Değeri [alt, ust] aralığına sıkıştırır. */
export function sinirla(deger: number, alt: number, ust: number): number {
  return Math.min(ust, Math.max(alt, deger));
}
