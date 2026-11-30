/**
 * Etkileşimli SVG harita: tek parmak/fare ile kaydırma, iki parmak ve tekerlek ile yakınlaştırma,
 * dokununca eyalet seçimi, harita modları. Kendi ülkene yakınlaşarak açılır.
 */
import { HARITA } from '../veri/harita';
import { OYNANABILIR } from '../veri/ulkeler';
import type { OyunDurumu } from '../oyun/durum';
import { birlestir, kaydir, sigdir, sinirla, yakinlas, yolKutusu, type Boyut, type Kutu } from './gorunum';
import { orduYazisi } from '../oyun/istihbarat';
import { eyaletVergisi } from '../oyun/ekonomi';
import { eyaletUretimi } from '../oyun/uretim';
import { eyaletGidaUretimi } from '../oyun/gida';
import { BINA } from '../veri/tablolar';
import { OrduKatmani } from './ordu3d';
import { eyaletRengi, HARITA_MODLARI, lejant, MOD_ADI, type HaritaModu } from './modlar';

const SVG = 'http://www.w3.org/2000/svg';
/** Bu kadar pikselden az kayan dokunuş "tıklama" sayılır. */
const TIKLAMA_ESIGI = 8;

export interface HaritaSecenekleri {
  secince?: (id: number | null) => void;
  modDegisince?: (m: HaritaModu) => void;
  /** Ordu işaretine dokununca */
  orduSecince?: (id: number) => void;
}

/** Bu genişlikten (harita birimi) uzak görünümde yabancı ordular gizlenir; kalabalık olmasın. */
const YABANCI_ORDU_GENISLIGI = 700;
/** Bu genişlikten uzakta eyalet etiketleri gizlenir */
const ETIKET_GENISLIGI = 420;

export class HaritaGorunumu {
  readonly kok: HTMLDivElement;
  private svg: SVGSVGElement;
  private yollar: SVGPathElement[] = [];
  private secimCizgisi: SVGPathElement;
  private orduG: SVGGElement;
  private etiketG: SVGGElement;
  private gidilebilir: number[] = [];
  private gidilebilirG: SVGGElement;
  private seciliOrdu: number | null = null;
  /** Yürüyen orduların 3D askerleri (G24) */
  private katman: OrduKatmani;
  private lejantKutusu: HTMLDivElement;
  private modDugmeleri = new Map<HaritaModu, HTMLButtonElement>();
  private v: Kutu = { x: 0, y: 0, w: HARITA.genislik, h: HARITA.yukseklik };
  private ekran: Boyut = { w: 1, h: 1 };
  private readonly harita: Boyut = { w: HARITA.genislik, h: HARITA.yukseklik };
  private parmaklar = new Map<number, { x: number; y: number }>();
  private surukleme = 0;
  private cizimBekliyor = false;
  private secili: number | null = null;
  mod: HaritaModu = 'siyasi';

  constructor(kap: HTMLElement, private d: OyunDurumu, private secenek: HaritaSecenekleri = {}) {
    this.kok = document.createElement('div');
    this.kok.className = 'harita';
    this.svg = document.createElementNS(SVG, 'svg');
    this.svg.setAttribute('class', 'harita-svg');
    this.svg.setAttribute('preserveAspectRatio', 'none');

    const eyaletG = document.createElementNS(SVG, 'g');
    eyaletG.setAttribute('class', 'eyaletler');
    for (const e of HARITA.eyaletler) {
      const p = document.createElementNS(SVG, 'path');
      p.setAttribute('d', e.yol);
      p.dataset.id = String(e.id);
      eyaletG.append(p);
      this.yollar.push(p);
    }
    // Ülke sınırları eyalet sınırlarından kalın çizilir
    const sinirG = document.createElementNS(SVG, 'g');
    sinirG.setAttribute('class', 'ulke-sinirlari');
    for (const u of Object.values(HARITA.ulkeler)) {
      const p = document.createElementNS(SVG, 'path');
      p.setAttribute('d', u.sinir);
      sinirG.append(p);
    }
    this.secimCizgisi = document.createElementNS(SVG, 'path');
    this.secimCizgisi.setAttribute('class', 'secim-cizgisi');
    const denizG = document.createElementNS(SVG, 'g');
    denizG.setAttribute('class', 'deniz-gecisi');
    for (const [a, b] of HARITA.deniz) {
      const p = HARITA.eyaletler[a], q = HARITA.eyaletler[b];
      const l = document.createElementNS(SVG, 'line');
      l.setAttribute('x1', String(p.x)); l.setAttribute('y1', String(p.y));
      l.setAttribute('x2', String(q.x)); l.setAttribute('y2', String(q.y));
      denizG.append(l);
    }
    const baskentG = document.createElementNS(SVG, 'g');
    baskentG.setAttribute('class', 'baskentler');
    this.orduG = document.createElementNS(SVG, 'g');
    this.orduG.setAttribute('class', 'ordular');
    this.gidilebilirG = document.createElementNS(SVG, 'g');
    this.gidilebilirG.setAttribute('class', 'gidilebilir-katman');
    this.etiketG = document.createElementNS(SVG, 'g');
    this.etiketG.setAttribute('class', 'eyalet-etiketleri');
    this.svg.append(eyaletG, this.gidilebilirG, sinirG, denizG, this.secimCizgisi, baskentG, this.etiketG, this.orduG);
    this.etiketleriCiz();
    this.baskentleriCiz(baskentG);
    this.ordulariCiz();

    const modCubugu = document.createElement('div');
    modCubugu.className = 'harita-modlari';
    for (const m of HARITA_MODLARI) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = MOD_ADI[m];
      b.addEventListener('click', () => this.modSec(m));
      modCubugu.append(b);
      this.modDugmeleri.set(m, b);
    }
    this.lejantKutusu = document.createElement('div');
    this.lejantKutusu.className = 'harita-lejant';

    this.kok.append(this.svg, modCubugu, this.lejantKutusu);
    kap.append(this.kok);

    this.katman = new OrduKatmani(this.kok);
    this.svg.after(this.katman.tuval); // SVG'nin üstünde, düğmelerin altında
    this.katman.durumGuncelle(this.d, false);
    this.olaylariBagla();
    new ResizeObserver(() => this.boyutGuncelle()).observe(this.kok);
    this.boyutGuncelle();
    this.kendiUlkemeGit();
    this.modSec('siyasi');
  }

  private baskentleriCiz(g: SVGGElement): void {
    g.replaceChildren();
    for (const u of Object.values(this.d.ulkeler)) {
      if (!u.hayatta || !(u.anahtar in OYNANABILIR)) continue;
      const e = HARITA.eyaletler[u.baskent];
      const c = document.createElementNS(SVG, 'circle');
      c.setAttribute('cx', String(e.x)); c.setAttribute('cy', String(e.y)); c.setAttribute('r', '1');
      if (u.anahtar === this.d.oyuncu) c.setAttribute('class', 'benim');
      g.append(c);
    }
  }

  /** Ordu işaretleri: eyalet merkezinde, aynı eyaletteki ordular alt alta; yürüyenlerin rotası kesikli çizgi. */
  private ordulariCiz(): void {
    const g = this.orduG;
    g.replaceChildren();
    const sayac = new Map<number, number>();
    for (const o of this.d.ordular) {
      const e = HARITA.eyaletler[o.eyalet];
      const benim = o.sahip === this.d.oyuncu;
      if (benim && o.rota?.length) {
        const cizgi = document.createElementNS(SVG, 'polyline');
        cizgi.setAttribute('class', 'rota');
        cizgi.setAttribute('points', [o.eyalet, ...o.rota].map(i => `${HARITA.eyaletler[i].x},${HARITA.eyaletler[i].y}`).join(' '));
        g.prepend(cizgi);
      }
      const sira = sayac.get(o.eyalet) ?? 0;
      sayac.set(o.eyalet, sira + 1);
      const yazi = benim ? `${o.askerBin.toLocaleString('tr-TR')}B` : orduYazisi(this.d, this.d.oyuncu, o.sahip, o.askerBin);
      const gen = yazi.length * 6.6 + 10;
      const isaret = document.createElementNS(SVG, 'g');
      isaret.setAttribute('class', `ordu ${benim ? 'benim' : 'yabanci'}${o.rota?.length ? ' yuruyor' : ''}${o.id === this.seciliOrdu ? ' secili' : ''}`);
      isaret.dataset.ordu = String(o.id);
      // Ekranda hep aynı boyda: haritada konumlanır, ölçek CSS değişkeniyle küçülür
      isaret.style.transform = `translate(${e.x}px, ${e.y}px) scale(var(--olcek, 1)) translate(${-gen / 2}px, ${8 + sira * 20}px)`;
      const kutu = document.createElementNS(SVG, 'rect');
      kutu.setAttribute('width', String(gen)); kutu.setAttribute('height', '17'); kutu.setAttribute('rx', '4');
      const metin = document.createElementNS(SVG, 'text');
      metin.setAttribute('x', String(gen / 2)); metin.setAttribute('y', '12.5');
      metin.textContent = yazi;
      isaret.append(kutu, metin);
      g.append(isaret);
    }
  }

  /** Seçili orduyu vurgular (null: hiçbiri). */
  orduVurgula(id: number | null): void {
    this.seciliOrdu = id;
    this.ordulariCiz();
  }

  /** Durum değişince (tur bitince) renkleri yeniler. */
  durumGuncelle(d: OyunDurumu): void {
    this.d = d;
    this.boya();
    this.baskentleriCiz(this.svg.querySelector('.baskentler')!);
    this.ordulariCiz();
    this.etiketleriCiz();
    this.katman.durumGuncelle(d, true);
  }

  /** Ordunun gidebileceği eyaletler yeşil yanıp söner (null: kapat) */
  gidilebilirGoster(idler: number[] | null): void {
    this.gidilebilir = idler ?? [];
    // Eyalet renginin üstüne yanıp sönen yarı saydam yeşil kopya
    this.gidilebilirG.replaceChildren(...this.gidilebilir.map(id => {
      const p = document.createElementNS(SVG, 'path');
      p.setAttribute('d', HARITA.eyaletler[id].yol);
      return p;
    }));
  }

  /** Oyuncunun eyaletlerinin üstünde: kazanç, nüfus, üretim ve süren inşaat */
  etiketleriCiz(): void {
    const g = this.etiketG;
    g.replaceChildren();
    const d = this.d;
    for (const e of d.eyaletler) {
      if (e.sahip !== d.oyuncu) continue;
      const v = HARITA.eyaletler[e.id];
      const uretim = eyaletUretimi(e, d).filter(([, n]) => n > 0).map(([k, n]) => `${k === 'İnşaat Malzemeleri' ? 'İnşaat' : k} +${n}`);
      const gida = eyaletGidaUretimi(e, d);
      const satirlar: [string, string][] = [
        [`+${eyaletVergisi(d, e).toLocaleString('tr-TR')} altın · ${(e.nufusBin / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} M`, 'ana'],
        [[gida ? `Gıda +${gida}` : '', ...uretim].filter(Boolean).join(' · '), 'uretim'],
      ];
      const is = e.insaatSirasi[0];
      if (is) satirlar.push([`İnşaat: ${BINA[is.bina]?.ad ?? is.bina} · ${is.kalanTur} tur`, 'insaat']);
      const gorunen = satirlar.filter(([m]) => m);
      const gen = Math.max(...gorunen.map(([m]) => m.length)) * 5.6 + 10, yuk = gorunen.length * 12 + 6;
      const kutu = document.createElementNS(SVG, 'g');
      kutu.setAttribute('class', 'eyalet-etiketi');
      kutu.style.transform = `translate(${v.x}px, ${v.y}px) scale(var(--olcek, 1)) translate(${-gen / 2}px, ${-yuk - 10}px)`;
      const arka = document.createElementNS(SVG, 'rect');
      arka.setAttribute('width', String(gen)); arka.setAttribute('height', String(yuk)); arka.setAttribute('rx', '4');
      kutu.append(arka);
      gorunen.forEach(([m, sinif], i) => {
        const t = document.createElementNS(SVG, 'text');
        t.setAttribute('x', String(gen / 2)); t.setAttribute('y', String(13 + i * 12));
        t.setAttribute('class', sinif);
        t.textContent = m;
        kutu.append(t);
      });
      g.append(kutu);
    }
  }

  modSec(m: HaritaModu): void {
    this.mod = m;
    for (const [k, b] of this.modDugmeleri) b.classList.toggle('secili', k === m);
    this.boya();
    this.lejantKutusu.replaceChildren(...lejant(m).map(s => {
      const satir = document.createElement('span');
      const kare = document.createElement('i');
      kare.style.background = s.renk;
      satir.append(kare, s.ad);
      return satir;
    }));
    this.secenek.modDegisince?.(m);
  }

  sec(id: number | null): void {
    if (this.secili !== null) this.yollar[this.secili].classList.remove('secili');
    this.secili = id;
    if (id !== null) this.yollar[id].classList.add('secili');
    // Seçili eyaletin kenarı ülke sınırlarının üstünde ayrı bir çizgiyle gösterilir
    this.secimCizgisi.setAttribute('d', id === null ? '' : HARITA.eyaletler[id].yol);
    this.secenek.secince?.(id);
  }

  get seciliEyalet(): number | null { return this.secili; }

  kendiUlkemeGit(): void {
    this.odaklan(this.d.eyaletler.filter(e => e.sahip === this.d.oyuncu).map(e => e.id), 2.6);
  }

  /** Verilen eyaletleri ekrana sığdırır. */
  odaklan(idler: number[], bosluk = 2.2): void {
    const kutular = idler.map(id => yolKutusu(HARITA.eyaletler[id].yol));
    if (kutular.length) this.gorunumAyarla(sigdir(birlestir(kutular), this.harita, this.ekran, bosluk));
  }

  private boya(): void {
    for (let i = 0; i < this.yollar.length; i++) this.yollar[i].setAttribute('fill', eyaletRengi(this.mod, this.d, i));
  }

  private boyutGuncelle(): void {
    const r = this.kok.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    this.ekran = { w: r.width, h: r.height };
    this.gorunumAyarla(this.v);
  }

  private gorunumAyarla(v: Kutu): void {
    this.v = sinirla(v, this.harita, this.ekran);
    if (this.cizimBekliyor) return;
    this.cizimBekliyor = true;
    requestAnimationFrame(() => {
      this.cizimBekliyor = false;
      const { x, y, w, h } = this.v;
      this.svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
      // Başkent noktaları ekranda hep aynı boyda kalsın
      this.svg.style.setProperty('--nokta', String((w / this.ekran.w) * 3.5));
      this.svg.style.setProperty('--olcek', String(w / this.ekran.w));
      this.svg.classList.toggle('uzak', w > YABANCI_ORDU_GENISLIGI);
      this.svg.classList.toggle('etiketsiz', w > ETIKET_GENISLIGI);
      this.katman.gorunumGuncelle({ v: this.v, ekran: this.ekran, uzak: w > YABANCI_ORDU_GENISLIGI });
    });
  }

  private yerel(e: PointerEvent | WheelEvent): { x: number; y: number } {
    const r = this.svg.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private olaylariBagla(): void {
    const s = this.svg;
    s.addEventListener('pointerdown', e => {
      s.setPointerCapture(e.pointerId);
      this.parmaklar.set(e.pointerId, this.yerel(e));
      if (this.parmaklar.size === 1) this.surukleme = 0;
      else this.surukleme = Infinity; // iki parmak hiçbir zaman tıklama değildir
    });
    s.addEventListener('pointermove', e => {
      const onceki = this.parmaklar.get(e.pointerId);
      if (!onceki) return;
      const simdi = this.yerel(e);
      if (this.parmaklar.size === 1) {
        this.surukleme += Math.hypot(simdi.x - onceki.x, simdi.y - onceki.y);
        this.parmaklar.set(e.pointerId, simdi);
        this.gorunumAyarla(kaydir(this.v, simdi.x - onceki.x, simdi.y - onceki.y, this.harita, this.ekran));
      } else if (this.parmaklar.size === 2) {
        const [aId, bId] = [...this.parmaklar.keys()];
        const digerId = e.pointerId === aId ? bId : aId;
        const diger = this.parmaklar.get(digerId)!;
        const eskiMesafe = Math.hypot(onceki.x - diger.x, onceki.y - diger.y);
        const yeniMesafe = Math.hypot(simdi.x - diger.x, simdi.y - diger.y);
        this.parmaklar.set(e.pointerId, simdi);
        const ortaEski = { x: (onceki.x + diger.x) / 2, y: (onceki.y + diger.y) / 2 };
        const ortaYeni = { x: (simdi.x + diger.x) / 2, y: (simdi.y + diger.y) / 2 };
        let v = kaydir(this.v, ortaYeni.x - ortaEski.x, ortaYeni.y - ortaEski.y, this.harita, this.ekran);
        if (eskiMesafe > 0) v = yakinlas(v, ortaYeni.x, ortaYeni.y, yeniMesafe / eskiMesafe, this.harita, this.ekran);
        this.gorunumAyarla(v);
      }
    });
    const birak = (e: PointerEvent) => {
      if (!this.parmaklar.has(e.pointerId)) return;
      this.parmaklar.delete(e.pointerId);
      if (e.type === 'pointerup' && this.parmaklar.size === 0 && this.surukleme < TIKLAMA_ESIGI) {
        const ust = document.elementFromPoint(e.clientX, e.clientY);
        const ordu = ust?.closest<SVGGElement>('[data-ordu]');
        if (ordu) { this.secenek.orduSecince?.(Number(ordu.dataset.ordu)); return; }
        const hedef = ust?.closest<SVGPathElement>('path[data-id]');
        this.sec(hedef ? Number(hedef.dataset.id) : null);
      }
    };
    s.addEventListener('pointerup', birak);
    s.addEventListener('pointercancel', birak);
    s.addEventListener('wheel', e => {
      e.preventDefault();
      const { x, y } = this.yerel(e);
      this.gorunumAyarla(yakinlas(this.v, x, y, Math.exp(-e.deltaY * 0.0015), this.harita, this.ekran));
    }, { passive: false });
  }
}
