/**
 * Ana menü (G23): devam et, yeni oyun, ülke seçimi (100 ülke), süre ve rakip sayısı.
 * Seçim bitince geri çağrı ile oyunu başlatır; ekranı kabuk devralır.
 */
import { HARITA } from '../veri/harita';
import { KULTUR_PASIFI, type Kultur } from '../veri/kultur';
import { OYUN_SURELERI } from '../veri/tablolar';
import { OYNANABILIR, OYNANABILIR_ULKELER } from '../veri/ulkeler';
import type { OyunSuresi } from '../oyun/durum';
import { turTarihi } from '../oyun/durum';
import type { KayitOzeti } from '../oyun/kayit';
import { birlestir, sigdir, yolKutusu } from './gorunum';
import { ulkeRengi } from './modlar';

export interface YeniOyunSecimi { oyuncu: string; sure: OyunSuresi; botSayisi: number }

export interface MenuSecenekleri {
  kayit: KayitOzeti | null;
  devamEt: () => void;
  basla: (s: YeniOyunSecimi) => void;
}

const SVG = 'http://www.w3.org/2000/svg';
const RAKIP_SECENEKLERI = [0, 3, 6, 10];
const SURE_ACIKLAMASI: Record<OyunSuresi, string> = {
  'Hızlı': 'Kısa bir oyun',
  'Normal': 'Önerilen',
  'Uzun': 'Uzun soluklu, bağlılık önemli',
};

const milyon = (bin: number) => (bin / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const ad = (u: string) => HARITA.ulkeler[u]?.ad ?? u;

export class AnaMenu {
  private secili = 'Turkey';
  private sure: OyunSuresi = 'Normal';
  private botSayisi = 10;
  private arama = '';
  private onizleme: SVGSVGElement | null = null;

  constructor(private kok: HTMLElement, private secenek: MenuSecenekleri) {
    this.anaEkran();
  }

  private anaEkran(): void {
    const k = this.secenek.kayit;
    this.kok.innerHTML = `<div class="menu">
      <div class="menu-ust"><h1>HÂKİMİYET</h1><p>Gerçek dünya haritasında tur bazlı büyük strateji</p></div>
      <div class="menu-dugmeler">
        ${k ? `<button type="button" class="dugme altin menu-dugme" data-m="devam">Devam et
          <small>${ad(k.oyuncu)} · ${turTarihi(k.tur).metin} · ${k.sure} oyun${k.bitti ? ' · bitti' : ''}</small></button>` : ''}
        <button type="button" class="dugme menu-dugme ${k ? '' : 'altin'}" data-m="yeni">Yeni oyun<small>Ülkeni, oyun süresini ve rakip sayısını seç</small></button>
      </div>
      <p class="soluk ince menu-alt">Sürüm ${__SURUM__}</p>
    </div>`;
    this.kok.querySelector('[data-m="devam"]')?.addEventListener('click', () => this.secenek.devamEt());
    this.kok.querySelector('[data-m="yeni"]')!.addEventListener('click', () => this.secimEkrani());
  }

  private secimEkrani(): void {
    this.kok.innerHTML = `<div class="menu secim-ekrani">
      <header class="menu-baslik"><button type="button" class="kapat" data-m="geri" aria-label="Geri">‹</button><h2>Yeni oyun</h2></header>
      <div class="secim-govde">
        <section class="ulke-secimi">
          <input type="search" class="arama" placeholder="Ülke ara (${OYNANABILIR_ULKELER.length} ülke)" value="${this.arama}" aria-label="Ülke ara">
          <div class="ulke-listesi"></div>
        </section>
        <section class="ulke-ayrinti"></section>
      </div>
    </div>`;
    this.kok.querySelector('[data-m="geri"]')!.addEventListener('click', () => this.anaEkran());
    const arama = this.kok.querySelector<HTMLInputElement>('.arama')!;
    arama.addEventListener('input', () => { this.arama = arama.value; this.listeCiz(); });
    this.kok.querySelector('.ulke-listesi')!.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-u]');
      if (!b) return;
      this.secili = b.dataset.u!;
      this.listeCiz();
      this.ayrintiCiz();
      if (matchMedia('(max-width: 760px)').matches) this.kok.querySelector('.ulke-ayrinti')!.scrollIntoView({ behavior: 'smooth' });
    });
    this.listeCiz();
    this.ayrintiCiz();
  }

  private listeCiz(): void {
    const q = this.arama.trim().toLocaleLowerCase('tr');
    const liste = OYNANABILIR_ULKELER
      .filter(u => !q || ad(u.anahtar).toLocaleLowerCase('tr').includes(q) || HARITA.ulkeler[u.anahtar].kultur.toLocaleLowerCase('tr').includes(q))
      .sort((a, b) => ad(a.anahtar).localeCompare(ad(b.anahtar), 'tr'));
    this.kok.querySelector('.ulke-listesi')!.innerHTML = liste.map(u => `
      <button type="button" class="ulke-satiri ${u.anahtar === this.secili ? 'secili-ulke' : ''}" data-u="${u.anahtar}">
        <i class="kare" style="background:${ulkeRengi(u.anahtar)}"></i><b>${ad(u.anahtar)}</b>
        <span class="soluk ince">${milyon(u.nufusBin)} M · ${HARITA.eyaletler.filter(e => e.ulke === u.anahtar).length} eyalet</span>
      </button>`).join('') || '<p class="soluk" style="padding:10px">Bulunamadı.</p>';
  }

  private ayrintiCiz(): void {
    const u = OYNANABILIR[this.secili], kultur = HARITA.ulkeler[u.anahtar].kultur as Kultur;
    const eyaletler = HARITA.eyaletler.filter(e => e.ulke === u.anahtar);
    const kutu = this.kok.querySelector('.ulke-ayrinti')!;
    kutu.innerHTML = `<div class="onizleme"></div>
      <h3>${ad(u.anahtar)}</h3>
      <p class="soluk ince">Başkent ${u.baskent.ad} · ${milyon(u.nufusBin)} milyon · ${eyaletler.length} eyalet · ${kultur} kültürü</p>
      <div class="kart"><h4>${u.ozellik.ad}</h4><p class="soluk">${u.ozellik.aciklama}</p>
        <p class="soluk ince" style="margin-top:6px">Kültür: ${KULTUR_PASIFI[kultur]}</p></div>
      <div class="etiket2">Oyun süresi</div>
      <div class="sureler">${(Object.keys(OYUN_SURELERI) as OyunSuresi[]).map(s => {
        const k = OYUN_SURELERI[s];
        return `<button type="button" class="dugme ${s === this.sure ? 'secili-dugme' : ''}" data-sure="${s}"><b>${s}</b>
          <small>${k.tur} tur · eyaletlerin %${Math.round(k.eyaletOrani * 100)}'${k.eyaletOrani === 0.3 ? 'u' : 'si'} + %${k.bagliligi} bağlılık<br>${SURE_ACIKLAMASI[s]}</small></button>`;
      }).join('')}</div>
      <div class="etiket2">Rakip (bot) sayısı <span>diğer ülkeler pasif</span></div>
      <div class="secim">${RAKIP_SECENEKLERI.map(n => `<button type="button" class="${n === this.botSayisi ? 'secili' : ''}" data-bot="${n}">${n === 0 ? 'Yok' : n}</button>`).join('')}</div>
      <button type="button" class="dugme altin genis" data-m="basla">${ad(u.anahtar)} ile başla</button>
      ${this.secenek.kayit ? '<p class="soluk ince" style="margin-top:6px">Yeni oyun, kayıtlı oyununun yerine geçer.</p>' : ''}`;
    kutu.querySelectorAll<HTMLElement>('[data-sure]').forEach(b => b.addEventListener('click', () => { this.sure = b.dataset.sure as OyunSuresi; this.ayrintiCiz(); }));
    kutu.querySelectorAll<HTMLElement>('[data-bot]').forEach(b => b.addEventListener('click', () => { this.botSayisi = Number(b.dataset.bot); this.ayrintiCiz(); }));
    kutu.querySelector('[data-m="basla"]')!.addEventListener('click', () => {
      if (this.secenek.kayit && !this.secenek.kayit.bitti && !confirm('Kayıtlı oyunun silinecek. Yeni oyun başlasın mı?')) return;
      this.secenek.basla({ oyuncu: this.secili, sure: this.sure, botSayisi: this.botSayisi });
    });
    kutu.querySelector('.onizleme')!.append(this.onizlemeCiz(u.anahtar));
  }

  /** Seçilen ülkeye yakınlaşmış küçük harita; ülke altın rengi */
  private onizlemeCiz(ulke: string): SVGSVGElement {
    if (!this.onizleme) {
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('class', 'onizleme-svg');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      for (const e of HARITA.eyaletler) {
        const p = document.createElementNS(SVG, 'path');
        p.setAttribute('d', e.yol);
        p.dataset.u = e.ulke;
        svg.append(p);
      }
      this.onizleme = svg;
    }
    const svg = this.onizleme;
    svg.querySelectorAll<SVGPathElement>('path').forEach(p => p.classList.toggle('benim', p.dataset.u === ulke));
    const kutu = birlestir(HARITA.eyaletler.filter(e => e.ulke === ulke).map(e => yolKutusu(e.yol)));
    const v = sigdir(kutu, { w: HARITA.genislik, h: HARITA.yukseklik }, { w: 320, h: 180 }, 1.8);
    svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
    return svg;
  }
}
