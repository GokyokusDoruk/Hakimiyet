/**
 * Teknoloji sekmesi: araştırma sırası (yuvalar, ilerleme, bekleyenler) ve dallar.
 * Düğmeler data-eylem ile kabukta işlenir: arastir, arastirma-cikar, arastirma-one, atilim.
 */
import { ATILIM_MALIYETI, ATILIMLAR, TEKNOLOJI } from '../veri/tablolar';
import type { OyunDurumu } from '../oyun/durum';
import {
  aktifArastirmalar, arastirmaHizi, arastirmaYuvasi, dalBilgisi, nadirGerekir, siradakiSeviye, tek,
} from '../oyun/teknoloji';

/** Alt dal bonusları (Refah) ve Kaynak alt dalının etkisi */
const ALT_DAL_ETKISI: Record<string, string> = {
  'Cep Telefonu': 'Ajan görev süresi -%25 (istihbarat gelince)',
  'Bilgisayar': 'Sanayi etkisi +%10',
  'Yemek Tabletleri': 'Gıda +%25',
  'Hastane Ekipmanı': 'Hastaneli eyaletlerde mutluluk +2, nüfus artışı +%5',
};

const sayiYaz = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 });

export function teknolojiSayfasi(d: OyunDurumu): string {
  const ulke = d.oyuncu, u = d.ulkeler[ulke];
  const hiz = arastirmaHizi(d, ulke), yuva = arastirmaYuvasi(d, ulke);
  const aktif = aktifArastirmalar(d, ulke);
  const aktifSira = new Set(aktif.filter(a => !a.bekliyor).map(a => a.sira));
  const bekleyen = new Map(aktif.filter(a => a.bekliyor).map(a => [a.sira, a.bekliyor!]));
  const sirada = (anahtar: string) => u.arastirmaSirasi.filter(x => x === anahtar).length;

  const sira = u.arastirmaSirasi.map((anahtar, i) => {
    const seviye = siradakiSeviye(d, ulke, i), tur = dalBilgisi(anahtar).dal.seviyeTuru;
    const ilerleme = aktifSira.has(i) ? u.arastirmaIlerlemesi[anahtar] ?? 0 : 0;
    const kalan = Math.ceil((tur - ilerleme) / hiz);
    const durum = aktifSira.has(i) ? `${kalan} tur` : bekleyen.has(i) ? `<span class="neg">${bekleyen.get(i)}</span>` : 'sırada';
    return `<div class="is"><div class="is-ad">${dalBilgisi(anahtar).ad} <span class="soluk ince">Sv ${seviye}${nadirGerekir(seviye) ? ` · ${nadirGerekir(seviye)} nadir element` : ''}</span>
        ${aktifSira.has(i) ? `<div class="mini"><i style="width:${Math.round((ilerleme / tur) * 100)}%"></i></div>` : ''}</div>
      <span class="is-tur">${durum}</span>
      ${i > 0 ? `<button type="button" class="kapat kucuk" data-eylem="arastirma-one" data-i="${i}" title="Öne al" aria-label="Öne al">↑</button>` : ''}
      <button type="button" class="kapat kucuk" data-eylem="arastirma-cikar" data-i="${i}" title="Sıradan çıkar" aria-label="Sıradan çıkar">×</button></div>`;
  }).join('');

  const satir = (anahtar: string, ad: string, etki: string, enYuksek: number) => {
    const sv = tek(d, ulke, anahtar), sk = sirada(anahtar);
    const pipler = Array.from({ length: enYuksek }, (_, i) => `<i class="${i < sv ? 'dolu' : i < sv + sk ? 'sirada' : ''}"></i>`).join('');
    const sonraki = sv + sk + 1;
    return `<div class="tek-satir"><div class="tek-ad">${ad ? `<b>${ad}</b><small>${etki}</small>` : `<span class="soluk">${etki}</span>`}</div>
      <span class="pipler" title="Seviye ${sv} / ${enYuksek}">${pipler}</span>
      <button type="button" class="dugme kucuk-dugme" data-eylem="arastir" data-v="${anahtar}" ${sonraki > enYuksek ? 'disabled' : ''}>${sonraki > enYuksek ? 'Tamam' : `+ Sv ${sonraki}`}</button></div>`;
  };

  const dallar = TEKNOLOJI.map(t => `<div class="kart"><h4>${t.ad} <span class="sag">${t.seviyeTuru} tur / seviye</span></h4>
    ${t.altDallar
      ? `<p class="soluk ince" style="margin-bottom:6px">${t.etki}</p>${t.altDallar.map(a => satir(`${t.id}/${a}`, a, ALT_DAL_ETKISI[a] ?? `${a} üretimi +%10`, t.enYuksekSeviye)).join('')}`
      : satir(t.id, '', `Her seviye: ${t.etki}`, t.enYuksekSeviye)}
  </div>`).join('');

  return `<div class="kart arastirma"><h4>Araştırma <span class="sag">${yuva} yuva · hız ×${sayiYaz(hiz)} · ${u.stok['Nadir Element'] ?? 0} nadir element</span></h4>
      ${sira || '<p class="soluk">Sıra boş. Aşağıdan araştırma ekle.</p>'}
      <p class="soluk ince" style="margin-top:6px">Aynı anda yuva sayısı kadar araştırma ilerler. Yuva: 1 temel, her Eğitim ve Araştırma Binası +1, Demokrasi +2. 4. ve 5. seviyeler başlarken nadir element harcar. Başkentte enerji yoksa araştırma yarı hızda.</p>
    </div>
    ${atilimKarti(d)}
    ${dallar}`;
}

/** Askerî atılımlar: 10 işlenmiş nadir element ile, her biri bir kez */
function atilimKarti(d: OyunDurumu): string {
  const u = d.ulkeler[d.oyuncu], stok = u.stok['İşlenmiş Nadir Element'] ?? 0;
  return `<div class="kart"><h4>Askerî atılımlar <span class="sag">${stok} işlenmiş nadir element</span></h4>
    ${ATILIMLAR.map(a => {
      const yapildi = u.atilimlar.includes(a.id);
      return `<div class="tek-satir"><div class="tek-ad"><b>${a.ad}</b><small>${a.etki} · kalıcı</small></div>
        <button type="button" class="dugme kucuk-dugme" data-eylem="atilim" data-v="${a.id}" ${yapildi || stok < ATILIM_MALIYETI ? 'disabled' : ''}>${yapildi ? 'Yapıldı' : `${ATILIM_MALIYETI} ile yap`}</button></div>`;
    }).join('')}
    <p class="soluk ince" style="margin-top:6px">İşlenmiş nadir element, Nadir Element İşleme Tesisi'nde üretilir: tesis her eyalete kurulabilir, seviye başına her tur 1 nadir elementi işler.</p>
  </div>`;
}
