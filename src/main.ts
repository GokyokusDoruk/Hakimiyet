import './arayuz/stil.css';
import { OYNANABILIR } from './veri/ulkeler';
import { yeniOyun } from './oyun/durum';
import { Kabuk } from './arayuz/kabuk';

// Ülke seçimi G23'te ana menüye gelecek; şimdilik adres satırından: ?ulke=Japan
const kok = document.querySelector<HTMLDivElement>('#uygulama');
if (!kok) throw new Error('#uygulama bulunamadı');

const istenen = new URLSearchParams(location.search).get('ulke') ?? 'Turkey';
// 10 bot (G20); sayı G23'te ana menüden seçilecek
const kabuk = new Kabuk(kok, yeniOyun({ oyuncu: istenen in OYNANABILIR ? istenen : 'Turkey', botSayisi: 10 }));
// Geliştirirken konsoldan bakmak için
(window as unknown as { kabuk: Kabuk }).kabuk = kabuk;
