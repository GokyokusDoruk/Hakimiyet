/**
 * Askerî atılımlar (TASARIM v0.6): 10 işlenmiş nadir element ile; her biri bir kez yapılır, etkisi kalıcıdır.
 * Saldırı Drone'u ve Savunma Tankı savas.ts'de, Verimli Motor ordu.ts'de (petrol) uygulanır.
 * İşlenmiş nadir element Nadir Element İşleme Tesisi'nde üretilir (uretim.ts, işleme binaları).
 */
import { ATILIM_MALIYETI, ATILIMLAR } from '../veri/tablolar';
import type { OyunDurumu } from './durum';

export type AtilimId = (typeof ATILIMLAR)[number]['id'];

export function atilimYap(d: OyunDurumu, ulke: string, id: AtilimId): void {
  const u = d.ulkeler[ulke];
  if (!ATILIMLAR.some(a => a.id === id)) throw new Error(`Bilinmeyen atılım: ${id}`);
  if (u.atilimlar.includes(id)) throw new Error('Bu atılım zaten yapıldı');
  const stok = u.stok['İşlenmiş Nadir Element'] ?? 0;
  if (stok < ATILIM_MALIYETI) throw new Error(`${ATILIM_MALIYETI} işlenmiş nadir element gerekiyor (elinde ${stok})`);
  u.stok['İşlenmiş Nadir Element'] = stok - ATILIM_MALIYETI;
  u.atilimlar.push(id);
}
