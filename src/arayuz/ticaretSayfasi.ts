/**
 * Ticaret sekmesi: komşular (talep ve arz), sabit oranlı teklif, düzenli anlaşmalar.
 * Düğmeler data-eylem ile kabukta işlenir: ticaret-ortak, ticaret-tur, ticaret-kat, ticaret-gonder, anlasma-iptal.
 * Kaynak seçimleri select[data-secim] ile.
 */
import { HARITA } from '../veri/harita';
import type { Kaynak } from '../veri/tablolar';
import type { OyunDurumu } from '../oyun/durum';
import { savasta } from '../oyun/savas';
import {
  komsuUlkeler, takasOrani, talepArz, teklifKontrol, teklifMiktari, ticaretBonusu, TICARET_KAYNAKLARI, type Teklif,
} from '../oyun/ticaret';

export interface TicaretSecimi { ortak: string | null; ver: Kaynak; al: Kaynak; kat: number; duzenli: boolean }

const ad = (u: string) => HARITA.ulkeler[u]?.ad ?? u;
const sayi = (n: number) => n.toLocaleString('tr-TR');

export function ticaretSayfasi(d: OyunDurumu, s: TicaretSecimi): string {
  const ben = d.oyuncu, stok = d.ulkeler[ben].stok;
  const komsular = komsuUlkeler(d, ben);
  if (!s.ortak || !komsular.includes(s.ortak)) s.ortak = komsular.find(k => !savasta(d, ben, k)) ?? null;

  const komsuKarti = `<div class="kart"><h4>Komşular <span class="sag">kara ve deniz geçişi · fetihle değişir</span></h4>
    ${komsular.map(k => {
      const t = talepArz(d, k), savas = savasta(d, ben, k);
      return `<button type="button" class="komsu ${k === s.ortak ? 'secili-komsu' : ''}" data-eylem="ticaret-ortak" data-v="${k}" ${savas ? 'disabled' : ''}>
        <span class="komsu-ust"><b>${ad(k)}</b><span class="soluk ince">${d.ulkeler[k].rol === 'bot' ? `rakip · ${d.ulkeler[k].botTipi!.ticaret ? 'ticaret seven' : 'ticaret istemeyen'} · tutum ${d.ulkeler[k].tutum}` : 'pasif'}</span>${k === s.ortak ? '<span class="etiket">SEÇİLİ</span>' : ''}${savas ? '<span class="etiket kirmizi-etiket">SAVAŞTA</span>' : ''}</span>
        <small><b>Talep ettikleri:</b> ${t.talep.slice(0, 5).join(', ') || 'yok'}<br><b>Verebildikleri:</b> ${t.arz.slice(0, 6).join(', ') || 'yok'}</small></button>`;
    }).join('') || '<p class="soluk">Komşun yok.</p>'}</div>`;

  let teklifKarti = '';
  if (s.ortak) {
    const teklif: Teklif = { ortak: s.ortak, ver: s.ver, al: s.al, kat: s.kat, duzenli: s.duzenli };
    const o = takasOrani(s.ver, s.al), m = teklifMiktari(teklif);
    const neden = teklifKontrol(d, ben, teklif);
    const secenek = (secili: Kaynak) => TICARET_KAYNAKLARI.map(k => `<option value="${k}" ${k === secili ? 'selected' : ''}>${k}</option>`).join('');
    const bonus = ticaretBonusu(ben, m.al) - m.al;
    teklifKarti = `<div class="kart"><h4>Teklif · ${ad(s.ortak)}</h4>
      <div class="secim">
        <button type="button" class="${!s.duzenli ? 'secili' : ''}" data-eylem="ticaret-tur" data-v="0">Tek seferlik</button>
        <button type="button" class="${s.duzenli ? 'secili' : ''}" data-eylem="ticaret-tur" data-v="1">Düzenli (her tur)</button>
      </div>
      <div class="oran">
        <label><span class="etiket2">Verdiğin <span>elinde ${sayi(stok[s.ver] ?? 0)}</span></span><select data-secim="ver">${secenek(s.ver)}</select></label>
        <span class="ok">→</span>
        <label><span class="etiket2">Aldığın <span>onda ${sayi(d.ulkeler[s.ortak].stok[s.al] ?? 0)}</span></span><select data-secim="al">${secenek(s.al)}</select></label>
      </div>
      <div class="not" style="margin-top:10px">Sabit oran: <b>${o.ver} ${s.ver} = ${o.al} ${s.al}</b>. Teklif bu oranın katlarıyla yapılır.</div>
      <div class="buyuk"><div><b>${sayi(m.ver)} ${s.ver}</b> <span class="soluk">→</span> <b>${sayi(m.al)} ${s.al}</b>${bonus ? ` <span class="pos ince">+${bonus} ülke özelliği</span>` : ''}
        <small>${s.duzenli ? 'her tur, savaş çıkana ya da iptal edilene kadar' : 'tek sefer'}</small></div>
        <div class="adimlayici"><button type="button" class="kapat kucuk" data-eylem="ticaret-kat" data-v="-1" aria-label="Azalt">−</button><b>×${s.kat}</b>
          <button type="button" class="kapat kucuk" data-eylem="ticaret-kat" data-v="1" aria-label="Artır">+</button></div></div>
      ${neden ? `<p class="neg ince" style="margin-top:8px">${neden}</p>` : ''}
      <button type="button" class="dugme altin genis" data-eylem="ticaret-gonder" ${neden ? 'disabled' : ''}>Teklifi gönder</button>
    </div>`;
  }

  const anlasmalar = d.anlasmalar.filter(a => a.a === ben || a.b === ben);
  const anlasmaKarti = `<div class="kart"><h4>Düzenli anlaşmalar <span class="sag">savaşta otomatik biter</span></h4>
    ${anlasmalar.map(a => {
      const [ortak, ver, vm, al, am] = a.a === ben ? [a.b, a.aVerir, a.aMiktar, a.bVerir, a.bMiktar] : [a.a, a.bVerir, a.bMiktar, a.aVerir, a.aMiktar];
      return `<div class="satir"><span>${ad(ortak)}: ${sayi(vm)} ${ver} → ${sayi(am)} ${al}</span><button type="button" class="dugme kucuk-dugme" style="margin-left:auto" data-eylem="anlasma-iptal" data-id="${a.id}">İptal</button></div>`;
    }).join('') || '<p class="soluk">Anlaşma yok.</p>'}
  </div>`;

  return `${komsuKarti}${teklifKarti}${anlasmaKarti}
    <p class="soluk ince surum">Komşu ülkeler, verecekleri kaynak kendi yedeklerinin altına düşmüyorsa teklifini kabul eder. Fazla enerjinin satışı ve botların pazarlığı sonra gelecek.</p>`;
}
