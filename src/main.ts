import './arayuz/stil.css';
import { OYNANABILIR } from './veri/ulkeler';
import { turTarihi, yeniOyun, type OyunDurumu } from './oyun/durum';
import { kaydet, kayitOzeti, tarayiciDeposu, yukle } from './oyun/kayit';
import { Kabuk } from './arayuz/kabuk';
import { AnaMenu, type YeniOyunSecimi } from './arayuz/menu';

// Açılışta ana menü (G23). Geliştirirken kısa yol: ?ulke=Japan&sure=Hızlı doğrudan yeni oyun açar.
const kok = document.querySelector<HTMLDivElement>('#uygulama');
if (!kok) throw new Error('#uygulama bulunamadı');
const depo = tarayiciDeposu();

function oyunuAc(d: OyunDurumu, mesaj = ''): void {
  kok!.replaceChildren();
  const kabuk = new Kabuk(kok!, d, { kaydet: depo ? x => kaydet(depo, x) : undefined });
  if (mesaj) kabuk.bildirim(mesaj);
  // Geliştirirken konsoldan bakmak için
  (window as unknown as { kabuk: Kabuk }).kabuk = kabuk;
}

function yeniBasla(s: YeniOyunSecimi): void {
  const d = yeniOyun(s);
  if (depo) kaydet(depo, d);
  oyunuAc(d);
}

const p = new URLSearchParams(location.search);
if (p.has('ulke')) {
  const ulke = p.get('ulke')!, sure = p.get('sure');
  history.replaceState(null, '', location.pathname);
  yeniBasla({ oyuncu: ulke in OYNANABILIR ? ulke : 'Turkey', botSayisi: 10, sure: sure === 'Hızlı' || sure === 'Uzun' ? sure : 'Normal' });
} else {
  new AnaMenu(kok, {
    kayit: depo ? kayitOzeti(depo) : null,
    devamEt: () => {
      const y = depo ? yukle(depo) : null;
      if (y && 'durum' in y) oyunuAc(y.durum, `Kaldığın yerden devam: ${turTarihi(y.durum.tur).metin}`);
    },
    basla: yeniBasla,
  });
}
