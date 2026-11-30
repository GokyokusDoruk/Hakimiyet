import './arayuz/stil.css';
import { HARITA } from './veri/harita';
import { OYNANABILIR } from './veri/ulkeler';
import { yeniOyun } from './oyun/durum';
import { HaritaGorunumu } from './arayuz/harita';

// G5: etkileşimli harita. Ülke seçimi G23'te ana menüye gelecek; şimdilik adres satırından: ?ulke=Japan
const kok = document.querySelector<HTMLDivElement>('#uygulama');
if (!kok) throw new Error('#uygulama bulunamadı');

const istenen = new URLSearchParams(location.search).get('ulke') ?? 'Turkey';
const d = yeniOyun({ oyuncu: istenen in OYNANABILIR ? istenen : 'Turkey' });

kok.innerHTML = `<header class="baslik"><h1>HÂKİMİYET</h1><span>Sürüm ${__SURUM__} · ${HARITA.ulkeler[d.oyuncu].ad} · harita</span></header>`;
const bilgi = document.createElement('div');
bilgi.className = 'eyalet-bilgi';
bilgi.hidden = true;

const milyon = (bin: number) => (bin / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 });

new HaritaGorunumu(kok, d, {
  secince: id => {
    bilgi.hidden = id === null;
    if (id === null) return;
    const e = d.eyaletler[id], v = HARITA.eyaletler[id];
    const sahip = e.sahip ? HARITA.ulkeler[e.sahip].ad : 'Özerk';
    bilgi.innerHTML = `<b>${v.ad}</b><span>${sahip} · ${milyon(e.nufusBin)} milyon · ${HARITA.ulkeler[e.cekirdek].kultur}</span><span>${v.kaynaklar.join(', ')}</span>`;
  },
});
kok.append(bilgi);
