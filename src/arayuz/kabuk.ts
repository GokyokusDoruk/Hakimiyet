/**
 * Ekran kabuğu: üst çubuk (altın, nüfus, ordu, enerji), 5 sekme, alttan açılan panel,
 * ortada açılan pencere (tur raporu vb.). Oyun durumunu turuBitir ile ilerletir.
 */
import { HARITA } from '../veri/harita';
import { ASKERE_ALMA_SEVIYELERI, BINA, KAYNAK_DEGERI, VERGI_SEVIYELERI, type Kaynak } from '../veri/tablolar';
import { OYNANABILIR } from '../veri/ulkeler';
import { turTarihi, type OyunDurumu } from '../oyun/durum';
import { turuBitir } from '../oyun/tur';
import { ekonomiDokumu, eyaletVergisi, vergiAyarla } from '../oyun/ekonomi';
import { insaatEkle, insaatIptal, insaatSecenekleri } from '../oyun/insaat';
import { eyaletUretimi, uretimDegisimi } from '../oyun/uretim';
import {
  adimTuru, askereAlmaAyarla, askereAlmaBeklentisi, askereAlmaTahmini, askerHedefi, durdur, gucCarpani, orduBirlestir, orduBol,
  gidilebilirEyaletler, orduPetrolIhtiyaci, orduPetrolu, SavasGerekli, yuruyusEmri,
} from '../oyun/ordu';
import { bahaneKalan, bahaneUret, saldiriGucu, savasAc, savasta, savunmaGucu, SAVAS_MUTLULUK } from '../oyun/savas';
import { SAVAS_BAHANESI_TUR } from '../veri/tablolar';
import { ISYAN, isyanRiski, mutlulukHedefi, politikaAyarla, POLITIKALAR } from '../oyun/toplum';
import type { Politika } from '../oyun/durum';
import { teknolojiSayfasi } from './teknolojiSayfasi';
import { ticaretSayfasi, type TicaretSecimi } from './ticaretSayfasi';
import { gorunenBilgi, istihbaratSayfasi, type GorevSecimi } from './istihbaratSayfasi';
import { gorevBaslat, gorevIptal, gorunurlukFarki, GORUNURLUK, orduYazisi, type GorevTipi } from '../oyun/istihbarat';
import { dalBilgisi } from '../oyun/teknoloji';
import { botTipiAdi, dunyaGerginligi, lider } from '../oyun/bot';
import { puanSiralamasi, SON_TURLAR, zaferDurumu } from '../oyun/sonuc';
import { OYUN_SURELERI } from '../veri/tablolar';
import { anlasmaIptal, komsuUlkeler, teklifGonder } from '../oyun/ticaret';
import { arastirmaCikar, arastirmaEkle, arastirmaOneAl } from '../oyun/teknoloji';
import { atilimYap, type AtilimId } from '../oyun/atilim';
import { ATOM_MUTLULUK_BEDELI, atomTesisiVar, bombaAlani, bombaAt, bombaYap } from '../oyun/atom';
import { ATOM_BOMBASI } from '../veri/tablolar';
import { tek } from '../oyun/teknoloji';
import { YONETIM_SEKILLERI, yonetimDegistir, yonetimEtkileri, yonetimKilidi } from '../oyun/yonetim';
import { YONETIM_KILIDI_TUR, type YonetimSekli } from '../veri/tablolar';
import { ASKERE_ALMA_SEVIYELERI as ASKERE_ALMA, EN_KUCUK_ORDU_BIN } from '../veri/tablolar';
import { enerjiAyarla, enerjiIhtiyaci, enerjiPlanla, petrolPayiAyarla } from '../oyun/enerji';
import { eyaletGidaUretimi, gidaDengesi, gidaTuketimi, nufusTahmini } from '../oyun/gida';
import { HaritaGorunumu } from './harita';
import { eyaletRengi, KAYNAK_RENGI, type HaritaModu } from './modlar';
import {
  baskentiOlan, binaListesi, eyaletOrdusu, milyon, RAPOR_RENGI, sayi, stokSatirlari, ulkeAdi, ulkeOzeti,
} from './ozet';

const SIMGE = {
  altin: '<svg class="i" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="#d9b25f" stroke="#8a6a20"/><circle cx="8" cy="8" r="3.5" fill="none" stroke="#8a6a20"/></svg>',
  nufus: '<svg class="i" viewBox="0 0 16 16" fill="#9fb4d8"><circle cx="5.5" cy="5" r="2.5"/><circle cx="11" cy="5.5" r="2"/><path d="M1 14c0-3 2-5 4.5-5S10 11 10 14z"/><path d="M8.5 14c.2-2.6 1.4-4.2 2.6-4.2 1.8 0 3.4 1.6 3.4 4.2z"/></svg>',
  ordu: '<svg class="i" viewBox="0 0 16 16"><path d="M8 1l6 2.5v4C14 11 11.5 14 8 15 4.5 14 2 11 2 7.5v-4z" fill="#c9764a" stroke="#6d3a1f"/><path d="M5 6l3 3 3-3" stroke="#fff" stroke-width="1.5" fill="none"/></svg>',
  enerji: '<svg class="i" viewBox="0 0 16 16"><path d="M9.5 1L3 9h4l-1 6 7-8.5H9z" fill="#f2d04a" stroke="#8d7412" stroke-linejoin="round"/></svg>',
};

export const SEKMELER = ['harita', 'ulke', 'teknoloji', 'ticaret', 'istihbarat'] as const;
export type Sekme = (typeof SEKMELER)[number];

const SEKME_ADI: Record<Sekme, string> = {
  harita: 'Harita', ulke: 'Ülke', teknoloji: 'Teknoloji', ticaret: 'Ticaret', istihbarat: 'İstihbarat',
};
const SEKME_SIMGESI: Record<Sekme, string> = {
  harita: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
  ulke: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 10l9-6 9 6"/><path d="M5 10v9M9.5 10v9M14.5 10v9M19 10v9M3 20h18"/></svg>',
  teknoloji: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3"/><path d="M7.5 15h9"/></svg>',
  ticaret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v18M5 7h14M5 7l-3 6a3 3 0 006 0zM19 7l-3 6a3 3 0 006 0z"/></svg>',
  istihbarat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/></svg>',
};

/** Henüz yapılmamış sekmelerde ne olacağı. */
const YAKINDA: Partial<Record<Sekme, [string, string]>> = {
};

/** Oyun sonu metni: kazanan oyuncu mu, bot mu */
function sonucMetni(neden: 'fetih' | 'puan' | 'baskentDustu', kazandin: boolean, kazanan: string | null): string {
  if (neden === 'baskentDustu') return 'Başkentin düştü. Ülken yıkıldı.';
  if (neden === 'fetih') return kazandin ? 'Dünya eyaletlerinin yeterli payını ele geçirdin ve bağlılıklarını kazandın.'
    : `${ulkeAdi(kazanan)} dünya hâkimiyetini ele geçirdi.`;
  return kazandin ? 'Süre doldu ve en yüksek Hâkimiyet Puanı senin.' : `Süre doldu; en yüksek Hâkimiyet Puanı ${ulkeAdi(kazanan)} ülkesinin.`;
}

export interface KabukSecenekleri {
  /** Her tur sonunda ve sayfa kapanırken çağrılır (otomatik kayıt) */
  kaydet?: (d: OyunDurumu) => void;
}

export class Kabuk {
  private harita!: HaritaGorunumu;
  private sekme: Sekme = 'harita';
  private oncekiMod: HaritaModu = 'siyasi';
  private panelTuru: 'eyalet' | 'ordu' | 'orduDetay' | null = null;
  /** Panelde gösterilen ordu */
  private seciliOrdu: number | null = null;
  /** Yürüyüş hedefi seçilen ordu (haritada eyalete dokunulmasını bekler) */
  private hedefOrdu: number | null = null;
  /** Atom bombasının hedefi seçiliyor mu */
  private bombaHedefi = false;
  /** Ticaret sekmesindeki seçimler */
  private gorev: GorevSecimi = { tip: 'koruma', ulke: null, eyalet: null };
  private ticaret: TicaretSecimi = { ortak: null, ver: 'Gıda', al: 'Petrol', kat: 1, duzenli: false };
  private ipucu!: HTMLDivElement;
  private bildirimKutusu!: HTMLDivElement;
  private bildirimZamani = 0;
  /** Eyalet panelinde bina listesi açık mı */
  private binaListesiAcik = false;
  private panelEyaleti: number | null = null;
  private el: {
    tarih: HTMLElement; turuBitir: HTMLButtonElement;
    altin: HTMLElement; nufus: HTMLElement; ordu: HTMLElement; enerji: HTMLElement;
    dugme: Record<'altin' | 'nufus' | 'ordu' | 'enerji', HTMLButtonElement>;
    haritaEkrani: HTMLElement; sayfa: HTMLElement; panel: HTMLElement; pencere: HTMLElement; pencereKutusu: HTMLElement;
    sekmeler: Map<Sekme, HTMLButtonElement>;
  };

  constructor(private kok: HTMLElement, private d: OyunDurumu, private secenek: KabukSecenekleri = {}) {
    kok.innerHTML = `
      <header class="ust">
        <div class="ust-satir">
          <div><div class="ulke-adi">${HARITA.ulkeler[d.oyuncu].ad}</div><div class="tarih"></div></div>
          <div class="bosluk"></div>
          <button type="button" class="turu-bitir">Turu Bitir</button>
        </div>
        <div class="ust-degerler">
          ${(['altin', 'nufus', 'ordu', 'enerji'] as const).map(k => `
            <button type="button" class="deger" data-k="${k}">${SIMGE[k]}
              <div><div class="l">${{ altin: 'Altın', nufus: 'Nüfus', ordu: 'Ordu', enerji: 'Enerji' }[k]}</div><div class="v"></div></div>
            </button>`).join('')}
        </div>
      </header>
      <main class="icerik">
        <section class="ekran harita-ekrani"><div class="alt-panel" aria-hidden="true"></div></section>
        <section class="ekran sayfa" hidden></section>
        <div class="pencere" hidden><div class="pencere-kutusu" role="dialog" aria-modal="true"></div></div>
      </main>
      <nav class="sekmeler">
        ${SEKMELER.map(s => `<button type="button" data-s="${s}">${SEKME_SIMGESI[s]}<span>${SEKME_ADI[s]}</span></button>`).join('')}
      </nav>`;
    const q = <T extends HTMLElement>(s: string) => kok.querySelector<T>(s)!;
    const dugme = (k: string) => q<HTMLButtonElement>(`.deger[data-k="${k}"]`);
    this.el = {
      tarih: q('.tarih'), turuBitir: q('.turu-bitir'),
      altin: dugme('altin').querySelector('.v')!, nufus: dugme('nufus').querySelector('.v')!,
      ordu: dugme('ordu').querySelector('.v')!, enerji: dugme('enerji').querySelector('.v')!,
      dugme: { altin: dugme('altin'), nufus: dugme('nufus'), ordu: dugme('ordu'), enerji: dugme('enerji') },
      haritaEkrani: q('.harita-ekrani'), sayfa: q('.sayfa'), panel: q('.alt-panel'),
      pencere: q('.pencere'), pencereKutusu: q('.pencere-kutusu'),
      sekmeler: new Map(SEKMELER.map(s => [s, q<HTMLButtonElement>(`.sekmeler [data-s="${s}"]`)])),
    };

    // Harita her zaman yerinde durur (boyutu kaybolmasın diye); diğer sayfalar üstüne açılır.
    this.harita = new HaritaGorunumu(this.el.haritaEkrani, d, {
      secince: id => {
        if (id !== null && this.hedefOrdu !== null) { this.hedefSec(id); return; }
        if (id === null && this.hedefOrdu !== null) this.hedefBitir();
        if (id !== null && this.bombaHedefi) { this.hedefBitir(); this.harita.sec(null); this.bombaOnayi(id); return; }
        if (id === null) this.paneliKapat(); else this.eyaletPaneli(id);
      },
      orduSecince: id => {
        this.orduDetayPaneli(id);
        // Kendi orduna dokununca doğrudan yürüyüş moduna geçilir
        if (this.d.ordular.find(o => o.id === id)?.sahip === this.d.oyuncu) this.orduModu(id);
      },
      modDegisince: m => {
        this.el.dugme.nufus.classList.toggle('secili', m === 'nufus');
        this.el.dugme.enerji.classList.toggle('secili', m === 'enerji');
      },
    });
    this.el.haritaEkrani.append(this.el.panel); // panel haritanın üstünde kalsın
    this.ipucu = document.createElement('div');
    this.ipucu.className = 'ipucu';
    this.ipucu.hidden = true;
    this.ipucu.innerHTML = '<span></span><button type="button" data-eylem="hedef-vazgec">Vazgeç</button>';
    this.bildirimKutusu = document.createElement('div');
    this.bildirimKutusu.className = 'bildirim';
    this.bildirimKutusu.hidden = true;
    this.el.haritaEkrani.append(this.ipucu, this.bildirimKutusu);
    kok.addEventListener('change', e => {
      const t = e.target as HTMLSelectElement;
      if (t.dataset.secim === 'ver' || t.dataset.secim === 'al') { this.ticaret[t.dataset.secim] = t.value as Kaynak; this.sayfaCiz(); }
      if (t.dataset.secim === 'gorev-ulke') { this.gorev.ulke = t.value; this.gorev.eyalet = null; this.sayfaCiz(); }
      if (t.dataset.secim === 'gorev-eyalet') { this.gorev.eyalet = Number(t.value); this.sayfaCiz(); }
    });
    kok.addEventListener('input', e => {
      const t = e.target as HTMLInputElement;
      if (t.classList.contains('bol-araligi')) t.parentElement!.querySelector('b')!.textContent = `${t.value}B`;
    });

    this.olaylariBagla();
    this.sekmeSec('harita');
    this.yenile();
  }

  get durum(): OyunDurumu { return this.d; }

  /** Otomatik kayıt; kayıt yapılamazsa (depo dolu vb.) oyuncu uyarılır ama oyun sürer */
  kaydet(): void {
    try { this.secenek.kaydet?.(this.d); } catch { this.bildirim('Oyun kaydedilemedi'); }
  }

  // ---------- Olaylar ----------

  private olaylariBagla(): void {
    this.el.turuBitir.addEventListener('click', () => this.turuBitir());
    for (const [s, b] of this.el.sekmeler) b.addEventListener('click', () => this.sekmeSec(s));
    this.el.dugme.altin.addEventListener('click', () => this.altinPenceresi());
    this.el.dugme.nufus.addEventListener('click', () => this.modDegistir('nufus'));
    this.el.dugme.enerji.addEventListener('click', () => this.modDegistir('enerji'));
    this.el.dugme.ordu.addEventListener('click', () => (this.panelTuru === 'ordu' ? this.paneliKapat() : this.orduPaneli()));
    this.el.pencere.addEventListener('click', e => { if (e.target === this.el.pencere) this.pencereyiKapat(); });
    this.kok.addEventListener('click', e => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-eylem]');
      if (!t) return;
      try { this.eylemYap(t); } catch (hata) { this.bildirim((hata as Error).message); }
    });
    // Tur içinde verilen emirler (vergi, inşaat, yürüyüş) sayfa kapanırken de kaydedilir
    addEventListener('pagehide', () => this.kaydet());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.kaydet(); });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (!this.el.pencere.hidden) this.pencereyiKapat();
      else if (this.hedefOrdu !== null || this.bombaHedefi) this.hedefBitir();
      else if (this.panelTuru) this.paneliKapat();
    });
  }

  /** data-eylem düğmelerinin işi; hata olursa bildirim gösterilir */
  private eylemYap(t: HTMLElement): void {
    {
      const eylem = t.dataset.eylem;
      if (eylem === 'pencere-kapat') this.pencereyiKapat();
      else if (eylem === 'panel-kapat') this.harita.sec(null);
      else if (eylem === 'bina-listesi') {
        this.binaListesiAcik = !this.binaListesiAcik;
        this.yenile();
      } else if (eylem === 'insaat-ekle') {
        insaatEkle(this.d, this.d.oyuncu, Number(t.dataset.id), t.dataset.bina!);
        this.binaListesiAcik = false;
        this.yenile();
      } else if (eylem === 'insaat-iptal') {
        insaatIptal(this.d, this.d.oyuncu, Number(t.dataset.id), Number(t.dataset.sira));
        this.yenile();
      } else if (eylem === 'enerji') {
        enerjiAyarla(this.d, this.d.oyuncu, Number(t.dataset.id), t.dataset.v === '1');
        this.harita.durumGuncelle(this.d);
        this.yenile();
      } else if (eylem === 'petrol-payi') {
        petrolPayiAyarla(this.d, this.d.oyuncu, Number(t.dataset.v));
        this.harita.durumGuncelle(this.d);
        this.yenile();
      } else if (eylem === 'bahane') {
        bahaneUret(this.d, this.d.oyuncu, t.dataset.ulke!);
        this.pencereyiKapat();
        this.yenile();
        this.bildirim(`${ulkeAdi(t.dataset.ulke!)} için savaş bahanesi hazırlanıyor: ${SAVAS_BAHANESI_TUR} tur`);
      } else if (eylem === 'savas-ilan' || eylem === 'surpriz') {
        savasAc(this.d, this.d.oyuncu, t.dataset.ulke!, eylem === 'surpriz');
        this.savastanSonraYuru(t);
      } else if (eylem === 'yonetim-sor') {
        const yeni = t.dataset.v as YonetimSekli;
        this.pencereAc(`<h3>${yeni} yönetimine geçilsin mi?</h3>
          <div class="alt-yazi">Geçtikten sonra ${YONETIM_KILIDI_TUR} tur değiştiremezsin.</div>
          <div class="kart">${yonetimEtkileri(yeni).map(x => `<div class="satir"><span>${x}</span></div>`).join('') || '<p class="soluk">Etkisi yok</p>'}</div>
          <button type="button" class="dugme genis-ince kirmizi" data-eylem="yonetim" data-v="${yeni}">${yeni} yönetimine geç</button>`, 'Vazgeç');
      } else if (eylem === 'yonetim') {
        yonetimDegistir(this.d, this.d.oyuncu, t.dataset.v as YonetimSekli);
        this.pencereyiKapat();
        this.yenile();
        this.bildirim(`Yönetim şekli: ${t.dataset.v}`);
      } else if (eylem === 'bomba-yap') {
        bombaYap(this.d, this.d.oyuncu);
        this.yenile();
        this.bildirim('Atom bombası yapıldı');
      } else if (eylem === 'bomba-hedef') {
        this.bombaHedefi = true;
        this.ipucu.querySelector('span')!.textContent = 'Atom bombası: hedef eyalete dokun';
        this.ipucu.hidden = false;
        this.sekmeSec('harita');
        this.harita.odaklan([], 1);
      } else if (eylem === 'bomba-at') {
        const hedef = Number(t.dataset.id);
        const sonuc = bombaAt(this.d, this.d.oyuncu, hedef, (tip, metin) => this.d.rapor.push({ tur: this.d.tur, tip, metin }));
        this.harita.durumGuncelle(this.d);
        this.yenile();
        this.pencereAc(`<h3>Atom bombası atıldı</h3><div class="alt-yazi">${HARITA.eyaletler[hedef].ad}</div>
          <div class="kart"><div class="satir"><span>Etkilenen eyalet</span><span class="v">${sonuc.eyaletler.length}</span></div>
          <div class="satir"><span>Ölen</span><span class="v neg">${sayi(sonuc.olenBin)} bin kişi</span></div>
          <div class="satir"><span>Yok olan asker</span><span class="v neg">${sayi(sonuc.yokOlanOrduBin)}B</span></div></div>`);
      } else if (eylem === 'yeni-oyun') {
        location.href = location.pathname; // ana menü
      } else if (eylem === 'ana-menu') {
        this.kaydet();
        location.href = location.pathname;
      } else if (eylem === 'gorev-tipi') {
        this.gorev = { tip: t.dataset.v as GorevTipi, ulke: null, eyalet: null };
        this.sayfaCiz();
      } else if (eylem === 'gorev-baslat') {
        const g = this.gorev;
        gorevBaslat(this.d, this.d.oyuncu, g.tip, g.tip === 'teknoloji' ? g.ulke! : g.eyalet!);
        this.yenile();
        this.bildirim('Ajan göreve çıktı');
      } else if (eylem === 'gorev-iptal') {
        gorevIptal(this.d, this.d.oyuncu, Number(t.dataset.id));
        this.yenile();
      } else if (eylem === 'ticaret-ortak') {
        this.ticaret.ortak = t.dataset.v!;
        this.sayfaCiz();
      } else if (eylem === 'ticaret-tur') {
        this.ticaret.duzenli = t.dataset.v === '1';
        this.sayfaCiz();
      } else if (eylem === 'ticaret-kat') {
        this.ticaret.kat = Math.max(1, this.ticaret.kat + Number(t.dataset.v));
        this.sayfaCiz();
      } else if (eylem === 'ticaret-gonder') {
        const s = this.ticaret;
        teklifGonder(this.d, this.d.oyuncu, { ortak: s.ortak!, ver: s.ver, al: s.al, kat: s.kat, duzenli: s.duzenli });
        this.yenile();
        this.bildirim(`${ulkeAdi(s.ortak)} teklifi kabul etti${s.duzenli ? ': düzenli anlaşma başladı' : ''}`);
      } else if (eylem === 'anlasma-iptal') {
        anlasmaIptal(this.d, this.d.oyuncu, Number(t.dataset.id));
        this.yenile();
      } else if (eylem === 'ticarete-git') {
        this.ticaret.ortak = t.dataset.v!;
        this.paneliKapat();
        this.sekmeSec('ticaret');
      } else if (eylem === 'atilim') {
        atilimYap(this.d, this.d.oyuncu, t.dataset.v as AtilimId);
        this.yenile();
        this.bildirim('Askerî atılım yapıldı');
      } else if (eylem === 'arastir') {
        arastirmaEkle(this.d, this.d.oyuncu, t.dataset.v!);
        this.yenile();
      } else if (eylem === 'arastirma-cikar') {
        arastirmaCikar(this.d, this.d.oyuncu, Number(t.dataset.i));
        this.yenile();
      } else if (eylem === 'arastirma-one') {
        arastirmaOneAl(this.d, this.d.oyuncu, Number(t.dataset.i));
        this.yenile();
      } else if (eylem === 'politika') {
        politikaAyarla(this.d, this.d.oyuncu, Number(t.dataset.id), t.dataset.v as Politika);
        this.yenile();
      } else if (eylem === 'askere-alma') {
        askereAlmaAyarla(this.d, this.d.oyuncu, Number(t.dataset.id), Number(t.dataset.v));
        this.yenile();
      } else if (eylem === 'ordu-sec') {
        const o = this.d.ordular.find(x => x.id === Number(t.dataset.ordu));
        if (o) this.harita.odaklan([o.eyalet], 4);
        this.orduDetayPaneli(Number(t.dataset.ordu));
      } else if (eylem === 'yurut') {
        this.orduModu(Number(t.dataset.ordu));
      } else if (eylem === 'hedef-vazgec') {
        this.hedefBitir();
      } else if (eylem === 'durdur') {
        durdur(this.d, this.d.oyuncu, Number(t.dataset.ordu));
        this.harita.durumGuncelle(this.d);
        this.yenile();
      } else if (eylem === 'bol') {
        const aralik = this.el.panel.querySelector<HTMLInputElement>('.bol-araligi')!;
        const yeni = orduBol(this.d, this.d.oyuncu, Number(t.dataset.ordu), Number(aralik.value));
        this.harita.durumGuncelle(this.d);
        this.yenile();
        this.bildirim(`Ordu ${yeni.id} ayrıldı: ${sayi(yeni.askerBin)}B`);
      } else if (eylem === 'birlestir') {
        const ana = orduBirlestir(this.d, this.d.oyuncu, Number(t.dataset.id));
        this.harita.durumGuncelle(this.d);
        if (ana) this.orduDetayPaneli(ana.id);
      } else if (eylem === 'vergi') {
        vergiAyarla(this.d, this.d.oyuncu, Number(t.dataset.id), Number(t.dataset.v));
        this.yenile();
      } else if (eylem === 'vergi-hepsi') {
        for (const e of this.d.eyaletler) if (e.sahip === this.d.oyuncu) vergiAyarla(this.d, this.d.oyuncu, e.id, Number(t.dataset.v));
        this.yenile();
        this.altinPenceresi();
      } else if (eylem === 'eyalete-git') {
        const id = Number(t.dataset.id);
        this.sekmeSec('harita');
        this.harita.odaklan([id], 4);
        this.harita.sec(id);
      }
    }
  }

  /** Nüfus ve Enerji düğmeleri harita modunu açıp kapatır. */
  private modDegistir(m: HaritaModu): void {
    this.sekmeSec('harita');
    if (this.harita.mod === m) this.harita.modSec(this.oncekiMod);
    else { this.oncekiMod = this.harita.mod; this.harita.modSec(m); }
  }

  sekmeSec(s: Sekme): void {
    this.sekme = s;
    for (const [k, b] of this.el.sekmeler) b.classList.toggle('secili', k === s);
    this.el.sayfa.hidden = s === 'harita';
    if (s !== 'harita') this.sayfaCiz();
  }

  // ---------- Tur ----------

  turuBitir(): void {
    if (this.d.sonuc) return;
    const onceki = turTarihi(this.d.tur).metin;
    this.d = turuBitir(this.d);
    this.kaydet();
    this.harita.durumGuncelle(this.d);
    this.yenile();
    this.turRaporu(onceki);
  }

  private turRaporu(ay: string): void {
    const satirlar = this.d.rapor.map(r =>
      `<div class="rapor-satiri"><i style="background:${RAPOR_RENGI[r.tip]}"></i><span>${r.metin}</span></div>`).join('');
    const son = this.d.sonuc;
    if (son) {
      const kazandin = son.kazanan === this.d.oyuncu;
      this.pencereAc(`<h3>${kazandin ? 'Zafer' : 'Oyun bitti'}</h3>
        <div class="alt-yazi">${turTarihi(son.tur).metin} · ${son.kazanan ? 'Kazanan: ' + ulkeAdi(son.kazanan) : 'Kazanan yok'}</div>
        <div class="kart">${sonucMetni(son.neden, kazandin, son.kazanan)}</div>
        <div class="kart"><h4>Hâkimiyet Puanı</h4>${son.siralama.map((s, i) => `<div class="satir"><span>${i + 1}. ${ulkeAdi(s.ulke)}${s.ulke === this.d.oyuncu ? ' <span class="etiket">SEN</span>' : ''}</span><span class="v">${sayi(s.puan)}</span></div>`).join('')}</div>
        <div class="kart">${satirlar}</div>
        <button type="button" class="dugme genis-ince" data-eylem="yeni-oyun">Ana menü<small>Yeni oyun başlat</small></button>`);
      return;
    }
    this.pencereAc(`<h3>Tur raporu</h3><div class="alt-yazi">${ay} · ${this.d.rapor.length} olay</div>
      <div class="kart">${satirlar}</div>`, `${turTarihi(this.d.tur).metin} ayına geç`);
  }

  // ---------- Çizim ----------

  /** Üst çubuğu, açık sayfayı ve açık paneli durumdan yeniden çizer. */
  yenile(): void {
    const o = ulkeOzeti(this.d);
    const t = turTarihi(this.d.tur);
    this.el.tarih.textContent = `${t.metin} · ${this.d.sonuc ? 'Oyun bitti' : `Tur ${this.d.tur + 1}`}`;
    this.el.altin.innerHTML = `${sayi(o.altin)} <span class="d ${o.altinDegisimi >= 0 ? 'pos' : 'neg'}">${o.altinDegisimi >= 0 ? '+' : ''}${sayi(o.altinDegisimi)}</span>`;
    this.el.nufus.textContent = `${milyon(o.nufusBin)} M`;
    this.el.ordu.textContent = `${sayi(o.orduBin)}B`;
    this.el.enerji.innerHTML = `<span class="${o.enerjiKarsilanan < o.enerjiIhtiyaci ? 'neg' : ''}">${o.enerjiKarsilanan}/${o.enerjiIhtiyaci}</span>`;
    this.el.turuBitir.disabled = !!this.d.sonuc;
    this.harita.etiketleriCiz();
    this.el.turuBitir.textContent = this.d.sonuc ? 'Oyun bitti' : 'Turu Bitir';
    if (this.sekme !== 'harita') this.sayfaCiz();
    if (this.panelTuru === 'ordu') this.orduPaneli();
    else if (this.panelTuru === 'orduDetay' && this.seciliOrdu !== null) this.orduDetayPaneli(this.seciliOrdu);
    else if (this.panelTuru === 'eyalet' && this.harita.seciliEyalet !== null) this.eyaletPaneli(this.harita.seciliEyalet);
  }

  private sayfaCiz(): void {
    if (this.sekme === 'ulke') { this.el.sayfa.innerHTML = this.ulkeSayfasi(); return; }
    if (this.sekme === 'teknoloji') { this.el.sayfa.innerHTML = teknolojiSayfasi(this.d); return; }
    if (this.sekme === 'ticaret') { this.el.sayfa.innerHTML = ticaretSayfasi(this.d, this.ticaret); return; }
    if (this.sekme === 'istihbarat') { this.el.sayfa.innerHTML = istihbaratSayfasi(this.d, this.gorev); return; }
    const [baslik, metin] = YAKINDA[this.sekme] ?? ['', ''];
    this.el.sayfa.innerHTML = `<div class="kart"><h4>${baslik}</h4><p class="soluk">${metin}</p><p class="soluk">Bu bölüm sonraki geliştirme adımlarında eklenecek.</p></div>`;
  }

  private ulkeSayfasi(): string {
    const d = this.d, u = d.ulkeler[d.oyuncu], o = ulkeOzeti(d), oz = OYNANABILIR[d.oyuncu].ozellik;
    const ilerleme = (ad: string, deger: number, hedef: number, renk = 'var(--gold)') => `
      <div class="ayir"><span>${ad}</span><b>%${deger} / %${hedef}</b></div>
      <div class="ilerleme"><i style="width:${Math.min(100, (deger / hedef) * 100)}%;background:${renk}"></i></div>`;
    const degisim = uretimDegisimi(d);
    const stokta = new Map<Kaynak, number>(stokSatirlari(d));
    const kaynaklar = [...new Set([...stokta.keys(), ...(Object.keys(degisim) as Kaynak[])])]
      .filter((k): k is Exclude<Kaynak, 'Altın'> => k !== 'Altın')
      .sort((a, b) => KAYNAK_DEGERI[b] - KAYNAK_DEGERI[a]);
    return `
      <div class="kart"><h4>Zafer ilerlemesi <span class="sag">${d.sure} oyun · Tur ${d.tur + 1} / ${OYUN_SURELERI[d.sure].tur}</span></h4>
        ${ilerleme('Dünya eyaletleri', o.dunyaPayi, o.hedefPay)}
        ${ilerleme('Ortalama bağlılık', o.ortalamaBaglilik, o.hedefBaglilik, 'var(--green)')}
        <p class="soluk ince">İki şartı birlikte sağlarsan kazanırsın. Süre dolunca en yüksek Hâkimiyet Puanı kazanır: (eyalet sayısı ÷ başlangıçtaki eyalet sayısı) × ortalama bağlılık + 10 × teknoloji seviyeleri + 10 × refah seviyeleri. Küçük ülkeler büyüdükçe büyüklerle eşit yarışır.</p>
      </div>
      ${this.puanKarti()}
      <div class="kart"><h4>Ülke özelliği <span class="sag">${oz.ad}</span></h4><p class="soluk">${oz.aciklama}</p></div>
      ${this.dunyaKarti()}
      ${this.yonetimKarti()}
      ${this.atomKarti()}
      ${this.uyariKarti()}
      ${this.savasKarti()}
      <div class="kart"><h4>Ülke durumu</h4>
        <div class="satir"><span>Yönetim</span><span class="v">${u.yonetim}</span></div>
        <div class="satir"><span>Ortalama mutluluk</span><span class="v">%${(() => { const b = d.eyaletler.filter(e => e.sahip === d.oyuncu); return b.length ? Math.round(b.reduce((s, e) => s + e.mutluluk, 0) / b.length) : 0; })()}</span></div>
        <div class="satir"><span>Nüfus</span><span class="v">${milyon(o.nufusBin)} M ${(() => { const n = nufusTahmini(d, d.oyuncu); return n ? `<span class="ince ${n > 0 ? 'pos' : 'neg'}">${n > 0 ? '+' : '-'}${sayi(Math.abs(n))} bin/tur</span>` : ''; })()}</span></div>
        <div class="satir"><span>Gıda</span><span class="v">${(() => { const g = gidaDengesi(d, d.oyuncu); return `<span class="${g.net >= 0 ? 'pos' : 'neg'}">${g.net >= 0 ? '+' : ''}${g.net}/tur</span> <span class="soluk ince">üretim ${g.uretim} · tüketim ${g.tuketim}</span>`; })()}</span></div>
        <div class="satir"><span>Ordu</span><span class="v">${sayi(o.orduBin)}B</span></div>
        <div class="satir"><span>Eyalet</span><span class="v">${o.eyaletSayisi}</span></div>
      </div>
      ${this.enerjiKarti()}
      <div class="kart"><h4>Kaynaklar <span class="sag">stok · üretim/tur</span></h4>
        <div class="satir"><span>${SIMGE.altin} Altın</span><span class="v">${sayi(o.altin)}</span></div>
        ${kaynaklar.map(k => {
          const f = degisim[k] ?? 0;
          return `<div class="satir"><span><i class="kare" style="background:${k in KAYNAK_RENGI ? KAYNAK_RENGI[k as keyof typeof KAYNAK_RENGI] : '#7fb34a'}"></i> ${k}</span><span class="v">${sayi(stokta.get(k) ?? 0)} ${f ? `<span class="ince ${f > 0 ? 'pos' : 'neg'}">${f > 0 ? '+' : ''}${sayi(f)}</span>` : ''}</span></div>`;
        }).join('')}
      </div>
      <button type="button" class="dugme genis-ince" data-eylem="ana-menu">Ana menü<small>Oyun kaydedilir; menüden devam edebilir ya da yeni oyun başlatabilirsin</small></button>
      <p class="soluk ince surum">Hâkimiyet · Sürüm ${__SURUM__}</p>`;
  }

  // ---------- Alt panel ----------

  private paneliAc(html: string, tur: 'eyalet' | 'ordu' | 'orduDetay'): void {
    if (tur !== 'orduDetay' && this.seciliOrdu !== null) { this.seciliOrdu = null; this.harita.orduVurgula(null); }
    const kaydirma = this.panelTuru === tur ? this.el.panel.scrollTop : 0;
    this.panelTuru = tur;
    this.el.panel.innerHTML = `<div class="tutamac"></div>${html}`;
    this.el.panel.scrollTop = kaydirma;
    this.el.panel.classList.add('acik');
    this.el.panel.setAttribute('aria-hidden', 'false');
    this.el.dugme.ordu.classList.toggle('secili', tur === 'ordu');
  }

  paneliKapat(): void {
    const eyalet = this.panelTuru === 'eyalet';
    if (this.panelTuru === 'orduDetay' && this.hedefOrdu !== null) this.hedefBitir();
    this.panelTuru = null;
    if (this.seciliOrdu !== null) { this.seciliOrdu = null; this.harita.orduVurgula(null); }
    this.el.panel.classList.remove('acik');
    this.el.panel.setAttribute('aria-hidden', 'true');
    this.el.dugme.ordu.classList.remove('secili');
    if (eyalet && this.harita.seciliEyalet !== null) this.harita.sec(null);
  }

  private eyaletPaneli(id: number): void {
    if (this.panelEyaleti !== id) this.binaListesiAcik = false;
    this.panelEyaleti = id;
    const d = this.d, e = d.eyaletler[id], v = HARITA.eyaletler[id];
    const benim = e.sahip === d.oyuncu;
    const baskent = baskentiOlan(d, id);
    const ulkeNufusu = e.sahip ? d.eyaletler.filter(x => x.sahip === e.sahip).reduce((s, x) => s + x.nufusBin, 0) : e.nufusBin;
    const alt = e.sahip === null ? 'Özerk bölge'
      : benim ? (e.cekirdek === d.oyuncu ? 'Çekirdek toprak' : `Fethedilmiş · eski sahibi ${ulkeAdi(e.cekirdek)}`)
      : ulkeAdi(e.sahip) + (e.sahip in OYNANABILIR ? '' : ' · oynanamayan ülke')
        + (savasta(d, d.oyuncu, e.sahip) ? ' · <span class="neg">savaştasın</span>'
          : bahaneKalan(d, d.oyuncu, e.sahip) !== null ? ` · bahane ${bahaneKalan(d, d.oyuncu, e.sahip) || 'hazır'}${bahaneKalan(d, d.oyuncu, e.sahip) ? ' tur' : ''}` : '');
    const cubuk = (ad: string, deger: number, iyi = true) => `<div class="cubuk"><div class="l"><span>${ad}</span><b>%${deger}</b></div>
      <div class="b"><i style="width:${deger}%;background:hsl(${Math.round((iyi ? deger : 100 - deger) * 1.2)},55%,45%)"></i></div></div>`;
    const risk = isyanRiski(d, e), mh = mutlulukHedefi(d, e);
    const ordular = eyaletOrdusu(d, id);
    const binalar = binaListesi(e);
    this.paneliAc(`
      <div class="panel-bas"><span class="nokta" style="background:${eyaletRengi('siyasi', d, id)}"></span>
        <div><h3>${v.ad}${baskent ? ' <span class="etiket">BAŞKENT</span>' : ''}</h3><div class="alt-yazi">${alt}</div></div>
        <button type="button" class="kapat" data-eylem="panel-kapat" aria-label="Kapat">×</button></div>
      ${benim ? `<div class="cubuklar">${cubuk('Bağlılık', e.baglilik)}${cubuk('Mutluluk', e.mutluluk)}${cubuk('İsyan riski', risk, false)}</div>
      <div class="not ince-not">Mutluluk her tur %${mh.hedef} hedefine doğru gider${mh.kalemler.length ? `: ${mh.kalemler.map(k => `${k.ad} ${k.puan > 0 ? '+' : ''}${k.puan}`).join(', ')}` : ''}.${risk >= ISYAN.esik ? ' <span class="neg">İsyan edebilir!</span>' : ''}</div>` : ''}
      <div class="bilgi">
        <div class="satir"><span class="m">Nüfus</span><span class="v">${milyon(e.nufusBin)} M <span class="soluk ince">· ülkenin %${ulkeNufusu ? Math.round((e.nufusBin / ulkeNufusu) * 100) : 0}'i</span></span></div>
        <div class="satir"><span class="m">Kaynak</span><span class="v">${v.kaynaklar.length ? (benim ? eyaletUretimi(e, d).map(([k, n]) => `<i class="kare" style="background:${KAYNAK_RENGI[k]}"></i> ${k} <span class="pos ince">+${n}</span>`) : v.kaynaklar.map(k => `<i class="kare" style="background:${KAYNAK_RENGI[k]}"></i> ${k}`)).join('<br>') : '<span class="soluk">Yok</span>'}</span></div>
        <div class="satir"><span class="m">Kültür</span><span class="v">${HARITA.ulkeler[e.cekirdek].kultur}</span></div>
        ${benim ? `
        <div class="satir"><span class="m">Gıda</span><span class="v">${(() => { const u = eyaletGidaUretimi(e, d), t = gidaTuketimi(e.nufusBin); return `üretim ${u} · tüketim ${t} <span class="${u - t >= 0 ? 'pos' : 'neg'}">(${u - t >= 0 ? '+' : ''}${u - t})</span>`; })()}</span></div>
        <div class="satir"><span class="m">Binalar</span><span class="v">${binalar.map(b => `${b.ad}${b.tekSeviye ? '' : ` <span class="soluk ince">Sv ${b.seviye}</span>`}`).join('<br>') || '<span class="soluk">Yok</span>'}</span></div>
        <div class="satir"><span class="m">Askere alma</span><span class="v">${ASKERE_ALMA_SEVIYELERI[e.askereAlma].ad}</span></div>
        <div class="satir"><span class="m">Enerji</span><span class="v">${e.enerjili ? '<span class="pos">Sağlanıyor</span>' : e.enerjiAcik ? '<span class="neg">Yetmiyor</span>' : '<span class="soluk">Kesildi</span>'} <span class="soluk ince">· ihtiyaç ${enerjiIhtiyaci(e)}</span></span></div>` : ''}
        ${ordular.map(o => `<div class="satir"><span class="m">Ordu</span><span class="v">${ulkeAdi(o.sahip)} · ${o.sahip === d.oyuncu ? `${sayi(o.askerBin)}B` : orduYazisi(d, d.oyuncu, o.sahip, o.askerBin)}</span></div>`).join('')}
        ${!benim && e.sahip !== null ? this.yabanciBilgi(e.sahip, id) : ''}
      </div>
      ${benim && e.cekirdek !== d.oyuncu ? this.politikaSecimi(id) : ''}
      ${benim ? this.askereAlmaSecimi(id) : ''}
      ${benim ? this.vergiSecimi(e.vergi, `${eyaletVergisi(d, e) ? `+${sayi(eyaletVergisi(d, e))} altın/tur` : 'gelir yok'}`, 'vergi', id) : ''}
      ${!benim && e.sahip !== null && komsuUlkeler(d, d.oyuncu).includes(e.sahip) && !savasta(d, d.oyuncu, e.sahip)
        ? `<button type="button" class="dugme genis-ince" style="margin-top:10px" data-eylem="ticarete-git" data-v="${e.sahip}">Ticaret teklif et<small>${ulkeAdi(e.sahip)} komşun</small></button>` : ''}
      ${benim ? `<button type="button" class="dugme genis-ince ${e.enerjiAcik ? 'kirmizi' : 'yesil'}" data-eylem="enerji" data-id="${id}" data-v="${e.enerjiAcik ? 0 : 1}">${e.enerjiAcik ? 'Enerjiyi kes' : 'Enerji sağla'}
        <small>${enerjiIhtiyaci(e)} birim enerji · enerjisiz eyalette fabrikalar yarı hızda çalışır</small></button>` : ''}
      ${benim ? this.uretimSirasi(id) : ''}`, 'eyalet');
  }

  /** Atom bombası kartı: Uranyum alt dalı 5'e ulaşınca ya da tesis/bomba varsa görünür */
  private atomKarti(): string {
    const d = this.d, u = d.ulkeler[d.oyuncu];
    const tesis = atomTesisiVar(d, d.oyuncu);
    if (!tesis && !u.atomBombasi && tek(d, d.oyuncu, 'kaynak/Uranyum') < ATOM_BOMBASI.gerekenUranyumSeviyesi) return '';
    const uranyum = u.stok['Uranyum'] ?? 0;
    return `<div class="kart"><h4>Atom bombası <span class="sag">${u.atomBombasi} bomba · ${sayi(uranyum)} uranyum</span></h4>
      ${tesis ? '' : '<p class="soluk">Bomba yapmak için bir eyalete Atom Bombası Tesisi kur (10 tur).</p>'}
      <div class="eylemler">
        <button type="button" class="dugme" data-eylem="bomba-yap" ${tesis && uranyum >= ATOM_BOMBASI.uranyum ? '' : 'disabled'}>Bomba yap<small>${ATOM_BOMBASI.uranyum} uranyum</small></button>
        <button type="button" class="dugme kirmizi" data-eylem="bomba-hedef" ${u.atomBombasi ? '' : 'disabled'}>Bomba at<small>Hedef ve komşuları yok olur</small></button>
      </div></div>`;
  }

  /** Bomba atmadan önce onay: etkilenen eyaletler, nüfus ve ordular */
  private bombaOnayi(hedef: number): void {
    const d = this.d, alan = bombaAlani(hedef);
    if (d.eyaletler[hedef].sahip === d.oyuncu) { this.bildirim('Kendi eyaletine bomba atamazsın'); return; }
    const nufus = alan.reduce((s, id) => s + d.eyaletler[id].nufusBin, 0);
    const ordu = d.ordular.filter(o => alan.includes(o.eyalet)).reduce((s, o) => s + o.askerBin, 0);
    const kendi = alan.filter(id => d.eyaletler[id].sahip === d.oyuncu).length;
    this.pencereAc(`<h3>${HARITA.eyaletler[hedef].ad} eyaletine atom bombası atılsın mı?</h3>
      <div class="alt-yazi">Hedef ve ona komşu bütün eyaletlerde nüfus, binalar ve ordular yok olur. Eyaletler sahiplerinde kalır.</div>
      <div class="kart">${alan.map(id => `<div class="satir"><span>${HARITA.eyaletler[id].ad}</span><span class="v">${ulkeAdi(d.eyaletler[id].sahip)} · ${milyon(d.eyaletler[id].nufusBin)} M</span></div>`).join('')}</div>
      <div class="not">Ölecek: ${sayi(nufus)} bin kişi · yok olacak asker: ${sayi(ordu)}B${kendi ? ` · <span class="neg">${kendi} eyaletin de etkilenir</span>` : ''}. Bütün eyaletlerinde mutluluk -${ATOM_MUTLULUK_BEDELI}; savaşta olmadığın ülkelerle savaş başlar.</div>
      <button type="button" class="dugme genis-ince kirmizi" style="margin-top:10px" data-eylem="bomba-at" data-id="${hedef}">Bombayı at</button>`, 'Vazgeç');
  }

  /** Hâkimiyet Puanı sıralaması; son 20 turda öne çıkar */
  private puanKarti(): string {
    const d = this.d, kalan = OYUN_SURELERI[d.sure].tur - d.tur;
    const s = puanSiralamasi(d);
    return `<div class="kart ${kalan <= SON_TURLAR ? 'arastirma' : ''}"><h4>Hâkimiyet Puanı <span class="sag">${kalan <= SON_TURLAR ? `son ${kalan} tur` : `${kalan} tur kaldı`}</span></h4>
      ${s.slice(0, 6).map((x, i) => { const z = zaferDurumu(d, x.ulke); return `<div class="satir"><span>${i + 1}. ${ulkeAdi(x.ulke)}${x.ulke === d.oyuncu ? ' <span class="etiket">SEN</span>' : ''}
        <span class="soluk ince">· eyalet %${z.eyaletPayi}, bağlılık %${z.baglilik}</span></span><span class="v">${sayi(x.puan)}</span></div>`; }).join('')}
    </div>`;
  }

  /** Dünya: gerginlik, lider, rakipler */
  private dunyaKarti(): string {
    const d = this.d, g = dunyaGerginligi(d), l = lider(d);
    const botlar = Object.values(d.ulkeler).filter(u => u.rol === 'bot');
    const ben = d.ulkeler[d.oyuncu];
    return `<div class="kart"><h4>Dünya <span class="sag">${l ? `lider: ${ulkeAdi(l)}` : 'lider yok'}</span></h4>
      <div class="ayir"><span>Dünya gerginliği</span><b>%${g}</b></div>
      <div class="ilerleme"><i style="width:${g}%;background:${g < 40 ? 'var(--green)' : g < 75 ? 'var(--yellow)' : 'var(--red)'}"></i></div>
      <p class="soluk ince" style="margin-bottom:6px">${g === 0 ? 'Dünya sakin: botlar henüz savaş açmıyor.' : g < 75 ? 'Genişleme dönemi: botlar fırsat kolluyor.' : 'Büyük savaşlar dönemi.'}${l ? ` ${ulkeAdi(l)} dünyanın dörtte birini geçti: komşu botlar ona yöneliyor.` : ''}</p>
      ${botlar.map(u => `<div class="satir"><span>${u.hayatta ? '' : '<s>'}${ulkeAdi(u.anahtar)}${u.hayatta ? '' : '</s>'} <span class="soluk ince">${botTipiAdi(u.botTipi!)}</span></span>
        <span class="v ince">${!u.hayatta ? 'yıkıldı' : ben.savaslar.includes(u.anahtar) ? '<span class="neg">savaştasın</span>' : u.bahaneler[d.oyuncu] !== undefined ? '<span class="neg">sana bahane hazırlıyor</span>'
          : u.savaslar.length ? `savaşta: ${u.savaslar.map(ulkeAdi).join(', ')}` : 'barışta'} · tutum ${u.tutum > 0 ? '+' : ''}${u.tutum}</span></div>`).join('')}
    </div>`;
  }

  /** Ülke sayfasındaki yönetim şekli seçimi */
  private yonetimKarti(): string {
    const d = this.d, u = d.ulkeler[d.oyuncu], kilit = yonetimKilidi(d, d.oyuncu);
    return `<div class="kart"><h4>Yönetim şekli <span class="sag">${kilit ? `${kilit} tur sonra değiştirilebilir` : `değiştirince ${YONETIM_KILIDI_TUR} tur kilitlenir`}</span></h4>
      <div class="yonetimler">${YONETIM_SEKILLERI.map(y => `<button type="button" class="dugme ${y === u.yonetim ? 'secili-dugme' : ''}" data-eylem="yonetim-sor" data-v="${y}" ${y === u.yonetim || kilit ? 'disabled' : ''}>
        <b>${y}</b><small>${yonetimEtkileri(y).join(' · ') || 'Etkisi yok'}</small></button>`).join('')}</div>
    </div>`;
  }

  /** Ülke sayfasındaki uyarılar: isyan riski yüksek eyaletler */
  private uyariKarti(): string {
    const d = this.d;
    const riskli = d.eyaletler.filter(e => e.sahip === d.oyuncu).map(e => ({ e, risk: isyanRiski(d, e) }))
      .filter(x => x.risk >= ISYAN.uyari).sort((a, b) => b.risk - a.risk);
    if (!riskli.length) return '';
    return `<div class="kart"><h4>Uyarılar <span class="sag">${riskli.length}</span></h4>
      ${riskli.map(({ e, risk }) => `<button type="button" class="sira" data-eylem="eyalete-git" data-id="${e.id}"><span><b>${HARITA.eyaletler[e.id].ad}</b>: isyan riski %${risk}</span><span class="sag ${risk >= ISYAN.esik ? 'neg' : ''}">${risk >= ISYAN.esik ? 'isyan edebilir' : 'yüksek'} ›</span></button>`).join('')}
      <p class="soluk ince">Karakol kur, vergiyi düşür ya da fethedilmiş eyalette Baskı politikasına geç.</p>
    </div>`;
  }

  /** Ülke sayfasındaki savaşlar ve hazırlanan bahaneler */
  private savasKarti(): string {
    const d = this.d, u = d.ulkeler[d.oyuncu];
    const bahaneler = Object.keys(u.bahaneler);
    if (!u.savaslar.length && !bahaneler.length) return '';
    return `<div class="kart"><h4>Savaşlar</h4>
      ${u.savaslar.map(s => `<div class="satir"><span>${ulkeAdi(s)}</span><span class="v neg">Savaştasın</span></div>`).join('')}
      ${bahaneler.map(s => { const k = bahaneKalan(d, d.oyuncu, s)!; return `<div class="satir"><span>${ulkeAdi(s)}</span><span class="v">${k ? `bahane ${k} tur sonra hazır` : '<span class="pos">bahane hazır</span>'}</span></div>`; }).join('')}
    </div>`;
  }

  /** Ülke sayfasındaki enerji kartı: kaynaklar, ihtiyaç, petrol payı. */
  private enerjiKarti(): string {
    const d = this.d, p = enerjiPlanla(d, d.oyuncu), pay = d.ulkeler[d.oyuncu].petrolEnerjiPayi;
    const benim = d.eyaletler.filter(e => e.sahip === d.oyuncu);
    const karanlik = benim.filter(e => e.enerjiAcik && !e.enerjili).map(e => HARITA.eyaletler[e.id].ad);
    return `<div class="kart"><h4>Enerji <span class="sag">karşılanan ${p.karsilanan} / ihtiyaç ${p.ihtiyac}</span></h4>
      ${p.kaynaklar.map(k => `<div class="satir"><span>${k.ad}</span><span class="v">${k.kullanilan} / ${k.kapasite}${k.yakilan ? ` <span class="soluk ince">· ${k.yakilan} ${k.yakit} yanar</span>` : ''}</span></div>`).join('')}
      <div class="satir"><span>Boşta kalan</span><span class="v soluk">${p.kapasite - p.karsilanan}</span></div>
      ${karanlik.length ? `<div class="not">Enerji yetmeyen eyaletler: ${karanlik.join(', ')}. Rüzgar, baraj, doğalgaz rafinerisi ya da nükleer santral kur, ya da petrolü enerjiye ayır.</div>` : ''}
      <div class="etiket2">Petrolün enerjiye ayrılan payı <span>her tur stoktan en fazla %${pay} · 1 petrol = 2 enerji · kalanı orduya</span></div>
      <div class="secim">${[0, 25, 50, 75, 100].map(v => `<button type="button" class="${v === pay ? 'secili' : ''}" data-eylem="petrol-payi" data-v="${v}">%${v}</button>`).join('')}</div>
    </div>`;
  }

  /** Eyaletin üretim sırası ve eklenebilecek binalar. */
  private uretimSirasi(id: number): string {
    const d = this.d, e = d.eyaletler[id];
    const malzeme = d.ulkeler[d.oyuncu].stok['İnşaat Malzemeleri'] ?? 0;
    const isler = e.insaatSirasi.map((is, i) => {
      const b = BINA[is.bina];
      const ilerleme = Math.round(((b.seviyeTuru - is.kalanTur) / b.seviyeTuru) * 100);
      return `<div class="is"><div class="is-ad">${b.ad}${b.enYuksekSeviye > 1 ? ` <span class="soluk ince">Sv ${is.seviye}</span>` : ''}
          ${i === 0 ? `<div class="mini"><i style="width:${ilerleme}%"></i></div>` : ''}</div>
        <span class="is-tur">${i === 0 ? `${is.kalanTur} tur` : 'sırada'}</span>
        <button type="button" class="kapat kucuk" data-eylem="insaat-iptal" data-id="${id}" data-sira="${i}" aria-label="Sıradan çıkar" title="Sıradan çıkar, malzeme iade edilir">×</button></div>`;
    }).join('');
    const stok = d.ulkeler[d.oyuncu].stok;
    const stoklar = [['Altın', stok['Altın'] ?? 0] as const, ...stokSatirlari(d)]
      .map(([k, n]) => `<span><i class="kare" style="background:${k === 'Altın' ? 'var(--gold)' : k in KAYNAK_RENGI ? KAYNAK_RENGI[k as keyof typeof KAYNAK_RENGI] : '#7fb34a'}"></i>${k} <b>${sayi(n)}</b></span>`).join('');
    const secenekler = this.binaListesiAcik ? `<div class="stok-ozeti">${stoklar}</div><div class="bina-listesi">${insaatSecenekleri(d, d.oyuncu, id).map(s => `
        <button type="button" class="dugme bina" data-eylem="insaat-ekle" data-id="${id}" data-bina="${s.bina.id}" ${s.engel ? 'disabled' : ''}>
          <span class="bina-ust"><b>${s.bina.ad}${s.bina.enYuksekSeviye > 1 && !s.engel?.startsWith('En') ? ` → Sv ${s.seviye}` : ''}</b>
            <span>${s.engel === 'En yüksek seviyede' ? s.engel : `${s.maliyet} malzeme · ${s.bina.seviyeTuru} tur`}</span></span>
          <small>${s.bina.aciklama}${s.engel && s.engel !== 'En yüksek seviyede' ? ` · <span class="neg">${s.engel}</span>` : ''}</small>
        </button>`).join('')}
        <p class="soluk ince">Madenler ve fabrikalar sadece eyalette o kaynak varsa listelenir.</p></div>` : '';
    return `<div class="etiket2">Üretim sırası <span>${e.insaatSirasi.length ? `aynı anda 1 inşaat · ${e.insaatSirasi.length} iş` : 'boş'}</span></div>
      ${isler}
      <button type="button" class="dugme genis-ince" data-eylem="bina-listesi">${this.binaListesiAcik ? 'Listeyi kapat' : 'Sıraya bina ekle'}
        <small>Elinde ${sayi(malzeme)} inşaat malzemesi var</small></button>
      ${secenekler}`;
  }

  /** Vergi seviyesi düğmeleri. id verilmezse bütün eyaletlere uygular. */
  private vergiSecimi(secili: number | null, aciklama: string, eylem: 'vergi' | 'vergi-hepsi', id?: number): string {
    const m = secili === null ? null : VERGI_SEVIYELERI[secili].mutluluk;
    return `<div class="etiket2">Vergi <span>${aciklama}${m === null ? '' : ` · mutluluk ${m > 0 ? '+' : ''}${m}`}</span></div>
      <div class="secim">${VERGI_SEVIYELERI.map((v, i) => `<button type="button" class="${i === secili ? 'secili' : ''}" data-eylem="${eylem}" data-v="${i}"${id === undefined ? '' : ` data-id="${id}"`}>${v.ad}</button>`).join('')}</div>`;
  }

  private orduPaneli(): void {
    const d = this.d;
    const benim = d.ordular.filter(o => o.sahip === d.oyuncu);
    const toplam = benim.reduce((s, o) => s + o.askerBin, 0);
    if (this.sekme !== 'harita') this.sekmeSec('harita');
    if (this.harita.seciliEyalet !== null) this.harita.sec(null);
    this.paneliAc(`
      <div class="panel-bas">${SIMGE.ordu}<div><h3>Ordularım · ${sayi(toplam)}B</h3>
        <div class="alt-yazi">Yeni askerler başkentte (${HARITA.eyaletler[d.ulkeler[d.oyuncu].baskent].ad}) toplanır</div></div>
        <button type="button" class="kapat" data-eylem="panel-kapat" aria-label="Kapat">×</button></div>
      ${benim.map(o => `<button type="button" class="sira" data-eylem="ordu-sec" data-ordu="${o.id}">
        <b>Ordu ${o.id}</b><span class="soluk">${HARITA.eyaletler[o.eyalet].ad}${o.rota?.length ? ` → ${HARITA.eyaletler[o.rota[o.rota.length - 1]].ad}` : ''}</span><span class="sag">${sayi(o.askerBin)}B ›</span></button>`).join('')
        || '<p class="soluk">Ordun yok.</p>'}
      ${this.orduOzeti()}`, 'ordu');
    this.harita.odaklan(benim.map(o => o.eyalet), 3);
  }

  /** Ordu listesinin altındaki askere alma ve petrol özeti */
  private orduOzeti(): string {
    const d = this.d, u = d.ulkeler[d.oyuncu], t = askereAlmaTahmini(d, d.oyuncu), petrol = orduPetrolIhtiyaci(d, d.oyuncu);
    return `<div class="bilgi" style="margin-top:8px">
      <div class="satir"><span class="m">Gelecek tur askere alınacak</span><span class="v">~${sayi(t.askerBin)}B <span class="soluk ince">· ${t.demir} demir</span></span></div>
      ${u.toplananAskerBin ? `<div class="satir"><span class="m">Başkentte toplanan</span><span class="v">${sayi(u.toplananAskerBin)}B <span class="soluk ince">· ${EN_KUCUK_ORDU_BIN}B olunca ordu olur</span></span></div>` : ''}
      <div class="satir"><span class="m">Yürüyüş petrolü</span><span class="v">${petrol}/tur <span class="soluk ince">· stok ${sayi(u.stok['Petrol'] ?? 0)}</span></span></div>
      <div class="satir"><span class="m">Petrol durumu</span><span class="v ${u.petrolOrani < 1 ? 'neg' : ''}">güç %${Math.round(gucCarpani(u.petrolOrani) * 100)} · eyalet başına ${adimTuru(u.petrolOrani)} tur</span></div>
    </div>
    ${t.demirYetmiyor ? '<div class="not" style="margin-top:8px">Demir yetmiyor: askere alma demirin yettiği kadar yapılacak.</div>' : ''}
    <div class="not" style="margin-top:8px">Askere alma eyalet panelinden ayarlanır. Her eyalet hedefiyle arasındaki farkın onda birini her tur alır; her 5 bin asker 1 demir ister. Askerler nüfustan düşer ve başkentte toplanır.</div>`;
  }

  /** Yabancı eyalette istihbarata göre görünen bilgiler (TASARIM v0.6 rakip eyalet kartı) */
  private yabanciBilgi(sahip: string, id: number): string {
    const d = this.d, u = d.ulkeler[sahip], f = gorunurlukFarki(d, d.oyuncu, sahip);
    const satir = (m: string, v: string) => `<div class="satir"><span class="m">${m}</span><span class="v">${v}</span></div>`;
    const tekler = Object.entries(u.teknoloji).filter(([, sv]) => sv > 0).sort((a, b) => b[1] - a[1]).slice(0, 4)
      .map(([k, sv]) => `${dalBilgisi(k).ad} ${sv}`).join(', ') || 'yok';
    const stoklar = (Object.entries(u.stok) as [string, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([k, n]) => `${sayi(n)} ${k}`).join(', ') || 'boş';
    return `${satir('Durum', u.rol === 'pasif' ? 'Pasif ülke · sadece kendini savunur' : u.rol === 'bot' ? `Rakip · ${botTipiAdi(u.botTipi!)}` : 'Oyuncu')}
      ${u.rol === 'bot' ? satir('Sana tutumu', `<span class="${u.tutum < 0 ? 'neg' : u.tutum > 0 ? 'pos' : ''}">${u.tutum > 0 ? '+' : ''}${u.tutum}</span>`) : ''}
      ${satir('Yönetim', `${u.yonetim} · ${d.eyaletler.filter(x => x.sahip === sahip).length} eyalet`)}
      ${f >= GORUNURLUK.kesinOrdu ? satir('Mutluluk', `%${d.eyaletler[id].mutluluk}`) : ''}
      ${f >= GORUNURLUK.teknoloji ? satir('Teknoloji', tekler) : ''}
      ${f >= GORUNURLUK.stok ? satir('Stoklar', stoklar) : ''}
      ${satir('İstihbarat', `${f > 0 ? '+' : ''}${f} · <span class="soluk ince">${gorunenBilgi(f)}</span>`)}`;
  }

  /** Fethedilmiş eyalette asimilasyon politikası */
  private politikaSecimi(id: number): string {
    const e = this.d.eyaletler[id], p = POLITIKALAR[e.politika];
    return `<div class="etiket2">Politika <span>${p.aciklama}</span></div>
      <div class="secim">${(Object.keys(POLITIKALAR) as Politika[]).map(k => `<button type="button" class="${k === e.politika ? 'secili' : ''}" data-eylem="politika" data-id="${id}" data-v="${k}">${POLITIKALAR[k].ad}</button>`).join('')}</div>`;
  }

  /** Eyalet panelindeki askere alma seçimi */
  private askereAlmaSecimi(id: number): string {
    const d = this.d, e = d.eyaletler[id];
    const beklenen = Math.round(askereAlmaBeklentisi(d, e));
    return `<div class="etiket2">Askere alma <span>hedef ${sayi(askerHedefi(d, e))}B · alınan ${sayi(e.alinanAskerBin)}B${beklenen ? ` · bu tur ~${sayi(beklenen)}B` : ''}</span></div>
      <div class="secim">${ASKERE_ALMA.map((s, i) => `<button type="button" class="${i === e.askereAlma ? 'secili' : ''}" data-eylem="askere-alma" data-id="${id}" data-v="${i}" title="nüfusun binde ${s.binde}'i">${s.ad}</button>`).join('')}</div>`;
  }

  /** Tek bir ordunun paneli: durum, yürüt, durdur, böl, birleştir */
  private orduDetayPaneli(id: number): void {
    const d = this.d, o = d.ordular.find(x => x.id === id);
    if (!o) { this.paneliKapat(); return; }
    if (this.sekme !== 'harita') this.sekmeSec('harita');
    if (this.harita.seciliEyalet !== null) this.harita.sec(null);
    this.seciliOrdu = id;
    this.harita.orduVurgula(id);
    const benim = o.sahip === d.oyuncu, u = d.ulkeler[o.sahip];
    const burada = d.ordular.filter(x => x.sahip === o.sahip && x.eyalet === o.eyalet && !x.rota?.length);
    const durum = o.rota?.length
      ? `Yürüyor → ${HARITA.eyaletler[o.rota[o.rota.length - 1]].ad} <span class="soluk ince">· ${o.rota.length} eyalet, yaklaşık ${o.rota.length * adimTuru(u.petrolOrani) - Math.floor((o.ilerleme ?? 0) / 3)} tur</span>`
      : 'Duruyor';
    const bolunur = benim && o.askerBin >= 2 * EN_KUCUK_ORDU_BIN;
    this.paneliAc(`
      <div class="panel-bas">${SIMGE.ordu}<div><h3>Ordu ${o.id} · ${benim ? `${sayi(o.askerBin)}B` : orduYazisi(d, d.oyuncu, o.sahip, o.askerBin)}</h3>
        <div class="alt-yazi">${benim ? '' : `${ulkeAdi(o.sahip)} · `}${HARITA.eyaletler[o.eyalet].ad}</div></div>
        <button type="button" class="kapat" data-eylem="panel-kapat" aria-label="Kapat">×</button></div>
      <div class="bilgi">
        <div class="satir"><span class="m">Durum</span><span class="v">${durum}</span></div>
        ${benim ? `<div class="satir"><span class="m">Güç</span><span class="v ${u.petrolOrani < 1 ? 'neg' : ''}">%${Math.round(gucCarpani(u.petrolOrani) * 100)} <span class="soluk ince">· petrol</span></span></div>
        <div class="satir"><span class="m">Petrol</span><span class="v">${o.rota?.length ? `${orduPetrolu(o, d)}/tur yürürken` : 'durunca harcamaz'}</span></div>` : ''}
      </div>
      ${benim ? `<div class="eylemler">
        <button type="button" class="dugme" data-eylem="yurut" data-ordu="${o.id}">Yürüt<small>Kendi eyaletlerine; yabancı topraklar savaşla</small></button>
        ${o.rota?.length ? `<button type="button" class="dugme" data-eylem="durdur" data-ordu="${o.id}">Durdur<small>Bulunduğu eyalette kalır</small></button>`
          : `<button type="button" class="dugme" data-eylem="birlestir" data-id="${o.eyalet}" ${burada.length > 1 ? '' : 'disabled'}>Birleştir<small>${burada.length > 1 ? `Buradaki ${burada.length} ordu tek olur` : 'Burada başka ordu yok'}</small></button>`}
      </div>
      ${bolunur ? `<div class="etiket2">Böl <span>her parça en az ${EN_KUCUK_ORDU_BIN}B</span></div>
      <div class="bol-satiri"><input type="range" class="bol-araligi" min="${EN_KUCUK_ORDU_BIN}" max="${o.askerBin - EN_KUCUK_ORDU_BIN}" value="${Math.floor(o.askerBin / 2)}"><b>${sayi(Math.floor(o.askerBin / 2))}B</b>
        <button type="button" class="dugme" data-eylem="bol" data-ordu="${o.id}">Ayır</button></div>` : ''}` : ''}`, 'orduDetay');
  }

  /** Yürüyüş hedefi seçildi */
  private hedefSec(eyalet: number): void {
    const id = this.hedefOrdu!;
    this.hedefBitir();
    try {
      const rota = yuruyusEmri(this.d, this.d.oyuncu, id, eyalet);
      this.bildirim(rota.length ? `Ordu ${id} yola çıktı: ${HARITA.eyaletler[eyalet].ad}, ${rota.length} eyalet` : `Ordu ${id} zaten orada`);
    } catch (hata) {
      if (hata instanceof SavasGerekli) { this.harita.sec(null); this.savasPenceresi(id, eyalet, hata.ulke); return; }
      this.bildirim((hata as Error).message);
    }
    this.harita.sec(null);
    this.harita.durumGuncelle(this.d);
    this.orduDetayPaneli(id);
  }

  /** Savaşta olmadığın bir ülkenin eyaletine yürümek: bahane üret ya da sürpriz savaş aç */
  private savasPenceresi(orduId: number, eyalet: number, ulke: string): void {
    const d = this.d, o = d.ordular.find(x => x.id === orduId)!;
    const savunanlar = d.ordular.filter(x => x.eyalet === eyalet && x.sahip === ulke);
    const savunma = Math.round(savunanlar.reduce((s, x) => s + savunmaGucu(d, x), 0));
    const kalan = bahaneKalan(d, d.oyuncu, ulke);
    const veri = `data-ulke="${ulke}" data-ordu="${orduId}" data-hedef="${eyalet}"`;
    this.pencereAc(`<h3>${ulkeAdi(ulke)} ile savaşta değilsin</h3>
      <div class="alt-yazi">Ordu ${o.id} (${sayi(o.askerBin)}B): ${HARITA.eyaletler[o.eyalet].ad} → ${HARITA.eyaletler[eyalet].ad}</div>
      <div class="kart">
        <div class="satir"><span>Senin saldırı gücün</span><span class="v">~${sayi(saldiriGucu(d, o))}</span></div>
        <div class="satir"><span>Oradaki savunma</span><span class="v">${gorunurlukFarki(d, d.oyuncu, ulke) < GORUNURLUK.yaklasikOrdu ? '<span class="soluk">bilinmiyor (istihbarat yetersiz)</span>'
          : savunanlar.length ? `${gorunurlukFarki(d, d.oyuncu, ulke) >= GORUNURLUK.kesinOrdu ? `~${sayi(savunma)}` : 'yaklaşık'} <span class="soluk ince">· ${orduYazisi(d, d.oyuncu, ulke, savunanlar.reduce((s, x) => s + x.askerBin, 0))}</span>` : '<span class="pos">ordu yok</span>'}</span></div>
        <p class="soluk ince" style="margin-top:6px">Güçlü olan kazanır, kaybedenin ordusu tamamen yok olur. Kazanan da kayıp verir. Ülkenin başkentini alırsan bütün stokları sana geçer.</p>
      </div>
      ${kalan === 0
        ? `<button type="button" class="dugme genis-ince kirmizi" data-eylem="savas-ilan" ${veri}>Savaş ilan et<small>Bahanen hazır · ordu hemen yürür</small></button>`
        : `<button type="button" class="dugme genis-ince" data-eylem="bahane" ${veri} ${kalan !== null ? 'disabled' : ''}>Savaş bahanesi üret<small>${kalan !== null ? `Hazırlanıyor: ${kalan} tur sonra savaş ilan edebilirsin` : `${SAVAS_BAHANESI_TUR} tur bekler · mutluluk -${SAVAS_MUTLULUK.bahane}`}</small></button>`}
      <button type="button" class="dugme genis-ince kirmizi" style="margin-top:8px" data-eylem="surpriz" ${veri}>Sürpriz savaş aç<small>Ordu hemen yürür · mutluluk -${SAVAS_MUTLULUK.surpriz} · ticaret anlaşmaları biter</small></button>`, 'Vazgeç');
  }

  /** Savaş açıldıktan sonra orduyu yola çıkarır */
  private savastanSonraYuru(t: HTMLElement): void {
    const orduId = Number(t.dataset.ordu), hedef = Number(t.dataset.hedef);
    const rota = yuruyusEmri(this.d, this.d.oyuncu, orduId, hedef);
    this.pencereyiKapat();
    this.harita.durumGuncelle(this.d);
    this.yenile();
    this.orduDetayPaneli(orduId);
    this.bildirim(`${ulkeAdi(t.dataset.ulke!)} ile savaş başladı. Ordu ${orduId} yola çıktı: ${rota.length} eyalet`);
  }

  /** Yürüyüş modu: ordunun gidebileceği eyaletler yanıp söner, haritada bir eyalete dokununca yürür */
  private orduModu(id: number): void {
    const o = this.d.ordular.find(x => x.id === id);
    if (!o || o.sahip !== this.d.oyuncu) return;
    this.hedefOrdu = id;
    this.ipucu.querySelector('span')!.textContent = `Ordu ${id}: yeşil yanan bir eyalete dokun`;
    this.ipucu.hidden = false;
    this.harita.gidilebilirGoster(gidilebilirEyaletler(this.d, this.d.oyuncu, o.eyalet));
  }

  private hedefBitir(): void {
    this.harita.gidilebilirGoster(null);
    this.hedefOrdu = null;
    this.bombaHedefi = false;
    this.ipucu.hidden = true;
  }

  /** Haritanın altında kısa süre görünen bildirim */
  bildirim(metin: string): void {
    this.bildirimKutusu.textContent = metin;
    this.bildirimKutusu.hidden = false;
    const zaman = ++this.bildirimZamani;
    setTimeout(() => { if (zaman === this.bildirimZamani) this.bildirimKutusu.hidden = true; }, 2600);
  }

  // ---------- Pencere ----------

  pencereAc(html: string, kapatYazisi = 'Kapat'): void {
    this.el.pencereKutusu.innerHTML = `${html}<button type="button" class="dugme altin genis" data-eylem="pencere-kapat">${kapatYazisi}</button>`;
    this.el.pencere.hidden = false;
  }

  pencereyiKapat(): void { this.el.pencere.hidden = true; }

  private altinPenceresi(): void {
    const d = this.d, o = ulkeOzeti(d), k = ekonomiDokumu(d, d.oyuncu);
    const benim = d.eyaletler.filter(e => e.sahip === d.oyuncu);
    const ortak = benim.every(e => e.vergi === benim[0]?.vergi) ? benim[0]?.vergi ?? null : null;
    const satir = (ad: string, n: number, sinif: string, isaret: string) => `<div class="satir"><span>${ad}</span><span class="v ${sinif}">${isaret}${sayi(n)}</span></div>`;
    const kaydirma = this.el.pencere.hidden ? 0 : this.el.pencereKutusu.scrollTop;
    this.pencereAc(`<h3>Altın</h3>
      <div class="alt-yazi">Stok ${sayi(o.altin)} · tur başına <b class="${k.net >= 0 ? 'pos' : 'neg'}">${k.net >= 0 ? '+' : ''}${sayi(k.net)}</b></div>
      <div class="kart"><h4>Gelirler <span class="sag pos">+${sayi(k.gelir)}</span></h4>
        ${k.gelirler.map(s => satir(s.ad, s.miktar, 'pos', '+')).join('') || '<p class="soluk">Gelir yok.</p>'}</div>
      <div class="kart"><h4>Giderler <span class="sag neg">-${sayi(k.gider)}</span></h4>
        ${k.giderler.map(s => satir(s.ad, s.miktar, 'neg', '-')).join('') || '<p class="soluk">Gider yok.</p>'}</div>
      ${benim.length > 1 ? `<div class="kart">${this.vergiSecimi(ortak, 'bütün eyaletlerde', 'vergi-hepsi')}</div>` : ''}
      <div class="not">Altın eksiye düşerse açık kadar değerdeki kaynaklar yok olur (önce stokta toplam değeri en yüksek olan).</div>`);
    this.el.pencereKutusu.scrollTop = kaydirma;
  }
}
