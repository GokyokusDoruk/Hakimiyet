/** Kültür grupları ve pasif özellikleri (TASARIM 3.1). Din yok. */
export const KULTURLER = [
  'Türk', 'Arap', 'Fars', 'Slav', 'Germen', 'Latin', 'Balkan', 'Kafkas', 'Anglo', 'Kuzey Amerika',
  'Hispanik', 'Brezilya', 'Çin', 'Hint', 'Japon-Kore', 'Güneydoğu Asya', 'Doğu-Güney Afrika', 'Batı-Orta Afrika',
] as const;
export type Kultur = (typeof KULTURLER)[number];

export const KULTUR_PASIFI: Record<Kultur, string> = {
  'Türk': 'Türk eyaletlerinde asimilasyon +%25',
  'Arap': 'Ülke geneli mutluluk +%10',
  'Fars': 'Fethedilen eyaletlerde başlangıç bağlılığı +%10',
  'Slav': 'Ordu artışı +%15',
  'Germen': 'Demir verimi +%15',
  'Latin': 'Propaganda maliyeti -%25',
  'Balkan': 'Kendi topraklarında savunma +%10',
  'Kafkas': 'Dağlık eyaletlerde savunma +%20',
  'Anglo': 'Deniz geçişli komşularla ticarette +%10',
  'Kuzey Amerika': 'Rakiplerin asimile edilmemiş komşu eyaletlerinde isyan riski +%10',
  'Hispanik': 'Komşu özerk eyaletleri almak daha kolay (savunmaları -%25)',
  'Brezilya': 'Kendi topraklarında savunma +%15',
  'Çin': 'Bina maliyeti -%15',
  'Hint': 'Gıda verimi +%15',
  'Japon-Kore': 'Araştırma hızı +%10',
  'Güneydoğu Asya': 'Ticaret gelirleri +%15',
  'Doğu-Güney Afrika': 'Topraklarındaki düşman ordusu her tur %2 kayıp verir',
  'Batı-Orta Afrika': 'Değerli maden verimi +%15',
};

/** Akraba kültürler: asimilasyon ×1,3 (TASARIM 3.2). İki yönlü. */
const AKRABA: [Kultur, Kultur][] = [
  ['Türk', 'Fars'], ['Latin', 'Germen'], ['Balkan', 'Slav'], ['Arap', 'Fars'], ['Türk', 'Kafkas'],
  ['Anglo', 'Kuzey Amerika'], ['Hispanik', 'Latin'], ['Hispanik', 'Brezilya'], ['Çin', 'Japon-Kore'],
  ['Çin', 'Güneydoğu Asya'], ['Doğu-Güney Afrika', 'Batı-Orta Afrika'], ['Anglo', 'Germen'], ['Balkan', 'Türk'],
];

export function asimilasyonCarpani(a: Kultur, b: Kultur): number {
  if (a === b) return 2;
  return AKRABA.some(([x, y]) => (x === a && y === b) || (x === b && y === a)) ? 1.3 : 1;
}
