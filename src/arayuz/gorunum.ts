/**
 * Harita görünümünün saf hesapları: görünen dikdörtgen (viewBox), kaydırma, yakınlaştırma, sığdırma.
 * DOM'a dokunmaz; test edilir.
 */
import { halkalar } from '../veri/baslangic';

export interface Kutu { x: number; y: number; w: number; h: number }
export interface Boyut { w: number; h: number }

/** En yakın görünüm: harita genişliğinin bu kadarı (yakınlaştırma sınırı). */
export const EN_DAR_GENISLIK = 40;

/** SVG yolunu (M/L/Z) çevreleyen dikdörtgen. */
export function yolKutusu(yol: string): Kutu {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const h of halkalar(yol)) for (const [x, y] of h) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function birlestir(kutular: Kutu[]): Kutu {
  const x0 = Math.min(...kutular.map(k => k.x)), y0 = Math.min(...kutular.map(k => k.y));
  const x1 = Math.max(...kutular.map(k => k.x + k.w)), y1 = Math.max(...kutular.map(k => k.y + k.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Genişliği sınırlar içinde tutar, merkezi haritanın içinde tutar. Oranı ekrandan alır. */
export function sinirla(v: Kutu, harita: Boyut, ekran: Boyut): Kutu {
  const oran = ekran.h / ekran.w;
  const enGenis = Math.max(harita.w, harita.h / oran);
  const w = Math.min(enGenis, Math.max(EN_DAR_GENISLIK, v.w));
  const h = w * oran;
  const mx = Math.min(harita.w, Math.max(0, v.x + v.w / 2));
  const my = Math.min(harita.h, Math.max(0, v.y + v.h / 2));
  return { x: mx - w / 2, y: my - h / 2, w, h };
}

/** Kutuyu ekran oranında, kenarlarında boşluk kalacak şekilde gösteren görünüm. */
export function sigdir(k: Kutu, harita: Boyut, ekran: Boyut, bosluk = 1.3): Kutu {
  const oran = ekran.h / ekran.w;
  const w = Math.max(k.w, k.h / oran) * bosluk;
  return sinirla({ x: k.x + k.w / 2 - w / 2, y: k.y + k.h / 2 - (w * oran) / 2, w, h: w * oran }, harita, ekran);
}

/** Ekran pikselinden harita koordinatına. */
export function haritaNoktasi(px: number, py: number, v: Kutu, ekran: Boyut): [number, number] {
  return [v.x + (px / ekran.w) * v.w, v.y + (py / ekran.h) * v.h];
}

/** Ekranda (px, py) noktası yerinde kalacak şekilde `carpan` kadar yakınlaştırır (>1 yaklaşır). */
export function yakinlas(v: Kutu, px: number, py: number, carpan: number, harita: Boyut, ekran: Boyut): Kutu {
  const [mx, my] = haritaNoktasi(px, py, v, ekran);
  const yeni = sinirla({ ...v, w: v.w / carpan }, harita, ekran);
  // Genişlik sınırlandıysa gerçek çarpanı kullan
  const x = mx - (px / ekran.w) * yeni.w;
  const y = my - (py / ekran.h) * yeni.h;
  return sinirla({ x, y, w: yeni.w, h: yeni.h }, harita, ekran);
}

/** Ekran pikseli cinsinden kaydırma (parmak sağa giderse harita sağa gider). */
export function kaydir(v: Kutu, dxPx: number, dyPx: number, harita: Boyut, ekran: Boyut): Kutu {
  return sinirla({ ...v, x: v.x - (dxPx / ekran.w) * v.w, y: v.y - (dyPx / ekran.h) * v.h }, harita, ekran);
}
