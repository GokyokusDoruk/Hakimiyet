/**
 * İstihbarat sekmesi: ajan yuvaları, yeni görev, komşularda görünürlük, yakalanan operasyonlar.
 * Düğmeler: gorev-tipi, gorev-baslat, gorev-iptal; seçimler select[data-secim="gorev-ulke" | "gorev-eyalet"].
 */
import { HARITA } from '../veri/harita';
import type { OyunDurumu } from '../oyun/durum';
import {
  ajanYuvasi, caliabilecekler, GOREV_BILGISI, gorevSuresi, gorunurlukFarki, GORUNURLUK, istihbaratSeviyesi, yakalanmaSansi,
  type GorevTipi,
} from '../oyun/istihbarat';
import { komsuUlkeler } from '../oyun/ticaret';

export interface GorevSecimi { tip: GorevTipi; ulke: string | null; eyalet: number | null }

const ad = (u: string) => HARITA.ulkeler[u]?.ad ?? u;
const eyaletAdi = (id: number) => HARITA.eyaletler[id].ad;

/** Görünürlük farkına göre ne görüldüğü */
export function gorunenBilgi(fark: number): string {
  if (fark >= GORUNURLUK.stok) return 'Her şey, kaynak stokları dahil';
  if (fark >= GORUNURLUK.ajan) return '+ Ajan faaliyetleri';
  if (fark >= GORUNURLUK.teknoloji) return '+ Teknoloji seviyeleri';
  if (fark >= GORUNURLUK.kesinOrdu) return 'Kesin ordu, mutluluk';
  if (fark >= GORUNURLUK.yaklasikOrdu) return 'Yaklaşık ordu';
  return 'Sadece temel bilgi';
}

export function istihbaratSayfasi(d: OyunDurumu, s: GorevSecimi): string {
  const ben = d.oyuncu;
  const gorevlerim = d.gorevler.filter(g => g.sahip === ben);
  const yuva = ajanYuvasi(d, ben);
  const etiket = (tip: GorevTipi) => tip === 'koruma' ? '<span class="etiket yesil-etiket">KORUMA</span>' : '<span class="etiket kirmizi-etiket">SALDIRI</span>';

  const yuvalar = `<div class="kart"><h4>Ajan yuvaları <span class="sag">İstihbarat ${istihbaratSeviyesi(d, ben)} · ${gorevlerim.length}/${yuva} dolu</span></h4>
    ${gorevlerim.map(g => `<div class="is">${etiket(g.tip)}<div class="is-ad"><b>${GOREV_BILGISI[g.tip].ad}</b>
        <small class="soluk ince" style="display:block">${g.eyalet !== undefined ? `${eyaletAdi(g.eyalet)} · ${ad(d.eyaletler[g.eyalet].sahip ?? '')}` : ad(g.ulke!)}${g.tip !== 'koruma' ? ` · her tur yakalanma %${Math.round(yakalanmaSansi(d, g) * 100)}` : ''}</small></div>
      <span class="is-tur">${g.kalanTur} tur</span>
      <button type="button" class="kapat kucuk" data-eylem="gorev-iptal" data-id="${g.id}" aria-label="Görevi bitir">×</button></div>`).join('')}
    ${gorevlerim.length < yuva ? '' : '<p class="soluk ince">Bütün yuvalar dolu. İstihbarat dalı her seviyede +1 yuva verir.</p>'}
  </div>`;

  // Hedef seçenekleri
  const yasayanlar = Object.values(d.ulkeler).filter(u => u.hayatta && u.anahtar !== ben && d.eyaletler.some(e => e.sahip === u.anahtar)).map(u => u.anahtar);
  const oncelik = new Set([...komsuUlkeler(d, ben), ...d.ulkeler[ben].savaslar]);
  const ulkeler = (s.tip === 'teknoloji' ? yasayanlar.filter(u => caliabilecekler(d, ben, u).length) : yasayanlar)
    .sort((a, b) => Number(oncelik.has(b)) - Number(oncelik.has(a)) || ad(a).localeCompare(ad(b), 'tr'));
  if (s.tip !== 'koruma' && (!s.ulke || !ulkeler.includes(s.ulke))) s.ulke = ulkeler[0] ?? null;
  const eyaletler = s.tip === 'koruma' ? d.eyaletler.filter(e => e.sahip === ben)
    : s.tip === 'karisiklik' && s.ulke ? d.eyaletler.filter(e => e.sahip === s.ulke) : [];
  if (s.tip !== 'teknoloji' && (s.eyalet === null || !eyaletler.some(e => e.id === s.eyalet))) s.eyalet = eyaletler[0]?.id ?? null;
  const ulkeSec = s.tip === 'koruma' ? '' : `<label><span class="etiket2">Hedef ülke</span><select data-secim="gorev-ulke">${ulkeler.map(u =>
    `<option value="${u}" ${u === s.ulke ? 'selected' : ''}>${ad(u)}${oncelik.has(u) ? ' (komşu)' : ''}</option>`).join('')}</select></label>`;
  const eyaletSec = s.tip === 'teknoloji' ? '' : `<label><span class="etiket2">${s.tip === 'koruma' ? 'Kendi eyaletin' : 'Hedef eyalet'}</span><select data-secim="gorev-eyalet">${eyaletler.map(e =>
    `<option value="${e.id}" ${e.id === s.eyalet ? 'selected' : ''}>${eyaletAdi(e.id)}</option>`).join('')}</select></label>`;
  const hazir = gorevlerim.length < yuva && (s.tip === 'teknoloji' ? !!s.ulke : s.eyalet !== null);
  const calinacak = s.tip === 'teknoloji' && s.ulke ? caliabilecekler(d, ben, s.ulke).length : 0;

  const yeni = `<div class="kart"><h4>Yeni görev <span class="sag">${gorevSuresi(d, ben)} tur sürer</span></h4>
    <div class="secim">${(Object.keys(GOREV_BILGISI) as GorevTipi[]).map(t => `<button type="button" class="${t === s.tip ? 'secili' : ''}" data-eylem="gorev-tipi" data-v="${t}">${GOREV_BILGISI[t].ad}</button>`).join('')}</div>
    <p class="soluk ince" style="margin:8px 0">${GOREV_BILGISI[s.tip].aciklama}${calinacak ? ` Senden ileride olduğu ${calinacak} teknoloji var.` : ''}</p>
    <div class="gorev-hedef">${ulkeSec}${eyaletSec}</div>
    ${s.tip === 'teknoloji' && !ulkeler.length ? '<p class="soluk ince">Teknolojide senden ileride olan ülke yok.</p>' : ''}
    <button type="button" class="dugme altin genis" data-eylem="gorev-baslat" ${hazir ? '' : 'disabled'}>Görevi başlat</button>
    <p class="soluk ince" style="margin-top:6px">Saldırı görevlerinde her tur yakalanma ihtimali var: hedefin istihbaratı seninkinden yüksekse ve orada CounterSpy varsa artar. Cep Telefonu görev süresini kısaltır.</p>
  </div>`;

  const izlenen = [...oncelik].filter(u => d.ulkeler[u]?.hayatta).sort((a, b) => ad(a).localeCompare(ad(b), 'tr'));
  const gorunurluk = `<div class="kart"><h4>Komşularda görünürlük <span class="sag">senin seviyen − onunki</span></h4>
    ${izlenen.map(u => { const f = gorunurlukFarki(d, ben, u); return `<div class="satir"><span>${ad(u)}</span><span class="soluk ince" style="margin-left:auto">${gorunenBilgi(f)}</span><b class="${f < 0 ? 'neg' : 'pos'}" style="width:28px;text-align:right">${f > 0 ? '+' : ''}${f}</b></div>`; }).join('') || '<p class="soluk">Komşun yok.</p>'}
  </div>`;

  const kayit = `<div class="kart"><h4>Yakalanan operasyonlar</h4>
    ${d.istihbaratKaydi.map(k => `<div class="rapor-satiri"><i style="background:${k.yakalandi ? 'var(--red)' : 'var(--muted)'}"></i><span>${k.metin} <span class="soluk ince">(${k.tur + 1}. tur)</span></span></div>`).join('') || '<p class="soluk">Henüz yok.</p>'}
  </div>`;

  return yuvalar + yeni + gorunurluk + kayit;
}
