import './arayuz/stil.css';
import { OYNANABILIR } from './veri/ulkeler';
import { turTarihi, yeniOyun, type OyunDurumu } from './oyun/durum';
import { kaydet, tarayiciDeposu, yukle } from './oyun/kayit';
import { Kabuk } from './arayuz/kabuk';

// Ana menü G23'te gelecek. Şimdilik: kayıt varsa kaldığın yerden devam edilir;
// yeni oyun için adres satırına ?ulke=Japan&sure=Hızlı (ya da ?yeni=1) yazılır.
const kok = document.querySelector<HTMLDivElement>('#uygulama');
if (!kok) throw new Error('#uygulama bulunamadı');

const p = new URLSearchParams(location.search);
const depo = tarayiciDeposu();
let durum: OyunDurumu | null = null;
let mesaj = '';

if (depo && !p.has('ulke') && !p.has('yeni')) {
  const y = yukle(depo);
  if (y && 'durum' in y) { durum = y.durum; mesaj = `Kaldığın yerden devam: ${turTarihi(durum.tur).metin}`; }
  else if (y) mesaj = `${y.hata}; yeni oyun başladı`;
}
if (!durum) {
  const ulke = p.get('ulke') ?? 'Turkey', sure = p.get('sure');
  durum = yeniOyun({
    oyuncu: ulke in OYNANABILIR ? ulke : 'Turkey', botSayisi: 10,
    sure: sure === 'Hızlı' || sure === 'Uzun' ? sure : 'Normal',
  });
  if (depo) kaydet(depo, durum);
}

const kabuk = new Kabuk(kok, durum, { kaydet: depo ? d => kaydet(depo, d) : undefined });
if (mesaj) kabuk.bildirim(mesaj);
// Adres satırındaki seçimler bir kez kullanıldı; yenileyince kayıttan devam edilsin
if (p.has('ulke') || p.has('yeni')) history.replaceState(null, '', location.pathname);
// Geliştirirken konsoldan bakmak için
(window as unknown as { kabuk: Kabuk }).kabuk = kabuk;
