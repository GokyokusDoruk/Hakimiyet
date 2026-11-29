/**
 * Tekrarlanabilir rastgele sayı (mulberry32). Bütün durumu tek bir 32 bit tam sayıdır;
 * oyun durumunda saklanır, böylece kayıttan yüklenen oyun aynı sonuçları üretir.
 */
export class Rastgele {
  constructor(public durum: number) {
    this.durum = durum >>> 0;
  }

  /** [0, 1) aralığında sayı */
  sonraki(): number {
    this.durum = (this.durum + 0x6d2b79f5) >>> 0;
    let t = this.durum;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** [alt, ust] aralığında tam sayı (iki uç dahil) */
  tamSayi(alt: number, ust: number): number {
    return alt + Math.floor(this.sonraki() * (ust - alt + 1));
  }

  /** Olasılığı `oran` (0–1) olan olay gerçekleşti mi */
  olur(oran: number): boolean {
    return this.sonraki() < oran;
  }

  sec<T>(dizi: readonly T[]): T {
    if (dizi.length === 0) throw new Error('Boş diziden seçim yapılamaz');
    return dizi[this.tamSayi(0, dizi.length - 1)];
  }
}

/** Metinden tohum üretir (FNV-1a). */
export function tohumOf(metin: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < metin.length; i++) h = Math.imul(h ^ metin.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
