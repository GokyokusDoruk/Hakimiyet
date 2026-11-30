/**
 * Mutluluk, bağlılık (asimilasyon), politika ve isyan (TASARIM 3.2, 4.2–4.5).
 * Bu dosyadaki sayılar taslaktır (G25'te dengelenecek). Ritim hedefi: fethedilen eyalet ~20 turda %50 bağlılık.
 */
import { HARITA } from '../veri/harita';
import { asimilasyonCarpani, type Kultur } from '../veri/kultur';
import { ASKERE_ALMA_SEVIYELERI, VERGI_SEVIYELERI, YONETIM } from '../veri/tablolar';
import type { EyaletDurumu, OyunDurumu, Politika } from './durum';
import type { TurBaglami } from './tur';
import { etki } from './ekonomi';
import { gidaDengesi, olasilikla } from './gida';
import { sinirla } from './sayi';
import { refahSeviyesi, tek } from './teknoloji';
import { eyalettekiKoruma, karisiklikVar, KARISIKLIK, KORUMA } from './istihbarat';

export const TEMEL_MUTLULUK = 60;
/** Mutluluk her tur hedefine en fazla bu kadar yaklaşır */
export const MUTLULUK_ADIMI = 3;
export const HASTANE_MUTLULUGU = 10;
export const KITLIK_MUTLULUGU = -20;
export const SAVAS_BASINA_MUTLULUK = -3;
export const OZERK_KOMSU_MUTLULUGU = -5;
export const ENERJISIZ_MUTLULUK = -5;
export const BASKI_MUTLULUGU = -10;
/** Refah teknolojisinde dünya ortalamasının 2 seviye gerisinde kalan ülke mutluluk kaybeder */
export const REFAH_GERIDE_MUTLULUK = -5;

/** Ülkenin refah seviyesi yaşayan oynanabilir ülkelerin ortalamasının 2'den fazla gerisinde mi */
export function refahGeride(d: OyunDurumu, ulke: string): boolean {
  const ulkeler = Object.values(d.ulkeler).filter(u => u.hayatta && u.rol !== 'pasif' || u.anahtar === ulke);
  if (ulkeler.length < 2) return false;
  const ort = ulkeler.reduce((s, u) => s + refahSeviyesi(d, u.anahtar), 0) / ulkeler.length;
  return refahSeviyesi(d, ulke) < ort - 2;
}

/** Bağlılık artışı (tur başına puan) */
export const BAGLILIK = { temel: 1, karakolSeviyesi: 0.3, cekirdekKomsu: 0.5, mutsuzCarpan: 0.5, mutsuzEsik: 30 } as const;

export const POLITIKALAR: Record<Politika, { ad: string; asimilasyon: number; risk: number; aciklama: string }> = {
  hosgoru: { ad: 'Hoşgörü', asimilasyon: 1, risk: 0, aciklama: 'Asimilasyon yavaş, isyan riski düşük' },
  baski: { ad: 'Baskı', asimilasyon: 0, risk: -25, aciklama: 'İsyan riski hızla düşer, asimilasyon durur, mutluluk -10' },
  iskan: { ad: 'İskân', asimilasyon: 3, risk: 0, aciklama: 'Göçmen gönderirsin: asimilasyon çok hızlı; her tur başkentten 50 bin kişi ve 20 altın' },
};
export const ISKAN = { nufusBin: 50, altin: 20 } as const;

/** İsyan riski: bu eşikten sonra isyan ihtimali başlar, uyarı daha önce verilir */
export const ISYAN = { uyari: 40, esik: 60, karakolSeviyesi: 8, ozerkKomsu: 10 } as const;

const ozerkKomsuSayisi = (d: OyunDurumu, id: number) => HARITA.komsu[id].filter(k => d.eyaletler[k].sahip === null).length;
const kultur = (ulke: string) => HARITA.ulkeler[ulke].kultur as Kultur;

export interface MutlulukKalemi { ad: string; puan: number }

/** Eyaletin mutluluk hedefi ve kalemleri. Mutluluk her tur bu hedefe doğru gider. */
export function mutlulukHedefi(d: OyunDurumu, e: EyaletDurumu): { hedef: number; kalemler: MutlulukKalemi[] } {
  if (e.sahip === null) return { hedef: e.mutluluk, kalemler: [] };
  const u = d.ulkeler[e.sahip];
  const kalemler: MutlulukKalemi[] = [
    { ad: 'Vergi', puan: VERGI_SEVIYELERI[e.vergi].mutluluk },
    { ad: 'Askere alma', puan: ASKERE_ALMA_SEVIYELERI[e.askereAlma].mutluluk },
    { ad: 'Yönetim', puan: YONETIM[u.yonetim].mutluluk },
    { ad: 'Ülke özelliği', puan: etki(e.sahip, 'mutluluk') },
    { ad: 'Hastane', puan: e.binalar.hastane ? HASTANE_MUTLULUGU + 2 * tek(d, e.sahip, 'refah/Hastane Ekipmanı') : 0 },
    { ad: 'CounterSpy', puan: eyalettekiKoruma(d, e.id) ? KORUMA.mutluluk : 0 },
    { ad: 'Refahta geride', puan: refahGeride(d, e.sahip) ? REFAH_GERIDE_MUTLULUK : 0 },
    { ad: 'Savaş', puan: u.savaslar.length * SAVAS_BASINA_MUTLULUK },
    { ad: 'Kıtlık', puan: (u.stok['Gıda'] ?? 0) === 0 && gidaDengesi(d, e.sahip).net < 0 ? KITLIK_MUTLULUGU : 0 },
    { ad: 'Enerji yok', puan: e.enerjili ? 0 : ENERJISIZ_MUTLULUK },
    { ad: 'Özerk komşular', puan: Math.max(-15, ozerkKomsuSayisi(d, e.id) * OZERK_KOMSU_MUTLULUGU) },
    { ad: 'Baskı', puan: e.cekirdek !== e.sahip && e.politika === 'baski' ? BASKI_MUTLULUGU : 0 },
  ].filter(k => k.puan !== 0);
  return { hedef: sinirla(TEMEL_MUTLULUK + kalemler.reduce((s, k) => s + k.puan, 0), 0, 100), kalemler };
}

/** Bir turda bağlılığın ne kadar artacağı (küsuratlı puan). Çekirdek toprakta 0. */
export function baglilikArtisi(d: OyunDurumu, e: EyaletDurumu): number {
  if (e.sahip === null || e.baglilik >= 100) return 0;
  const politika = e.cekirdek === e.sahip ? 1 : POLITIKALAR[e.politika].asimilasyon;
  if (politika === 0) return 0;
  const cekirdekKomsu = HARITA.komsu[e.id].some(k => d.eyaletler[k].sahip === e.sahip && d.eyaletler[k].cekirdek === e.sahip);
  const icGuvenlik = 1 + 0.25 * tek(d, e.sahip, 'icGuvenlik'); // İç Güvenlik: karakol ve asimilasyon +%25
  let artis = BAGLILIK.temel * asimilasyonCarpani(kultur(e.sahip), kultur(e.cekirdek)) * (1 + etki(e.sahip, 'asimilasyon') / 100) * politika * icGuvenlik
    + BAGLILIK.karakolSeviyesi * (e.binalar.karakol ?? 0) * icGuvenlik
    + (cekirdekKomsu ? BAGLILIK.cekirdekKomsu : 0)
    + (eyalettekiKoruma(d, e.id) ? KORUMA.baglilik : 0);
  if (e.mutluluk < BAGLILIK.mutsuzEsik) artis *= BAGLILIK.mutsuzCarpan;
  return artis;
}

/** İsyan riski %0–100: mutsuzluk, düşük bağlılık, özerk komşular; karakol ve baskı düşürür. Başkent isyan etmez. */
export function isyanRiski(d: OyunDurumu, e: EyaletDurumu): number {
  if (e.sahip === null || d.ulkeler[e.sahip].baskent === e.id) return 0;
  const politika = e.cekirdek === e.sahip ? 0 : POLITIKALAR[e.politika].risk;
  const ham = Math.max(0, 50 - e.mutluluk) + (100 - e.baglilik) * 0.3 + ozerkKomsuSayisi(d, e.id) * ISYAN.ozerkKomsu
    - (e.binalar.karakol ?? 0) * ISYAN.karakolSeviyesi * (1 + 0.25 * tek(d, e.sahip, 'icGuvenlik')) + politika
    + (karisiklikVar(d, e.id) ? KARISIKLIK.risk : 0) + (eyalettekiKoruma(d, e.id) ? KORUMA.risk : 0);
  return Math.round(sinirla(ham * (1 + etki(e.sahip, 'isyan') / 100), 0, 100));
}

export function politikaAyarla(d: OyunDurumu, ulke: string, eyalet: number, politika: Politika): void {
  const e = d.eyaletler[eyalet];
  if (!e || e.sahip !== ulke) throw new Error('Bu eyalet senin değil');
  if (!(politika in POLITIKALAR)) throw new Error(`Geçersiz politika: ${politika}`);
  if (e.cekirdek === ulke) throw new Error('Çekirdek toprakta politika seçilmez');
  e.politika = politika;
}

/** Tur aşaması (Refah, mutluluk, güvenlik, bağlılık): mutluluk hedefe gider, bağlılık artar, iskân yapılır. */
export function toplumAsamasi({ d, r, rapor }: TurBaglami): void {
  for (const e of d.eyaletler) {
    if (e.sahip === null) continue;
    const { hedef } = mutlulukHedefi(d, e);
    e.mutluluk += sinirla(hedef - e.mutluluk, -MUTLULUK_ADIMI, MUTLULUK_ADIMI);

    if (e.cekirdek !== e.sahip && e.politika === 'iskan') {
      const u = d.ulkeler[e.sahip], baskent = d.eyaletler[u.baskent];
      if ((u.stok['Altın'] ?? 0) >= ISKAN.altin && baskent.nufusBin > ISKAN.nufusBin * 10) {
        u.stok['Altın'] = (u.stok['Altın'] ?? 0) - ISKAN.altin;
        baskent.nufusBin -= ISKAN.nufusBin;
        e.nufusBin += ISKAN.nufusBin;
      } else {
        e.politika = 'hosgoru';
        if (e.sahip === d.oyuncu) rapor('uyari', `${HARITA.eyaletler[e.id].ad}: iskân için altın ya da nüfus yetmedi, Hoşgörü'ye dönüldü.`);
      }
    }

    const artis = baglilikArtisi(d, e);
    if (artis > 0) {
      e.baglilik = Math.min(100, e.baglilik + olasilikla(artis, r));
      if (e.baglilik >= 100 && e.cekirdek !== e.sahip) {
        if (e.sahip === d.oyuncu) rapor('bilgi', `${HARITA.eyaletler[e.id].ad} tamamen asimile oldu, artık çekirdek toprağın.`);
        e.cekirdek = e.sahip;
        e.politika = 'hosgoru';
      }
    }
  }
}

/**
 * Tur aşaması (İsyan kontrolü ve yayılması): risk eşiği aşan eyalet her tur (risk − 50)% ihtimalle isyan eder
 * ve özerk olur. Sahibinin oradaki orduları en yakın kendi eyaletine çekilir; yoksa dağılır.
 * Özerk eyalet komşularının mutluluğunu düşürüp riskini artırdığı için isyan yayılır.
 */
export function isyanAsamasi({ d, r, rapor }: TurBaglami): void {
  const riskler = d.eyaletler.map(e => isyanRiski(d, e)); // önce hepsi hesaplanır: aynı turda zincirleme olmaz
  const uyarilar: string[] = [];
  for (const e of d.eyaletler) {
    const risk = riskler[e.id];
    if (e.sahip === null || risk < ISYAN.uyari) continue;
    const sahip = e.sahip;
    if (risk >= ISYAN.esik && r.olur((risk - 50) / 100)) {
      e.sahip = null;
      e.insaatSirasi = [];
      const geri = HARITA.komsu[e.id].find(k => d.eyaletler[k].sahip === sahip);
      for (const o of d.ordular) if (o.sahip === sahip && o.eyalet === e.id) { o.eyalet = geri ?? -1; delete o.rota; delete o.ilerleme; }
      d.ordular = d.ordular.filter(o => o.eyalet !== -1);
      if (sahip === d.oyuncu) rapor('savas', `${HARITA.eyaletler[e.id].ad} isyan etti ve özerk oldu. Geri almak için ordu gönderebilirsin; bağlılık %0'dan başlar.`);
    } else if (sahip === d.oyuncu) {
      uyarilar.push(`${HARITA.eyaletler[e.id].ad} (%${risk})`);
    }
  }
  if (uyarilar.length) rapor('uyari', `İsyan riski yüksek: ${uyarilar.join(', ')}. Karakol kur, vergiyi düşür ya da Baskı politikasına geç.`);
}
