import './arayuz/stil.css';
import { HARITA } from './veri/harita';
import { OYNANABILIR, OYNANABILIR_ULKELER } from './veri/ulkeler';
import { baskentEyaleti, eyaletNufuslariBin } from './veri/baslangic';

// Veri önizlemesi: harita ve oyun verilerinin doğru üretildiğini gözle görmek için düz çizim.
// Etkileşimli harita (kaydırma, yakınlaştırma, seçim) G5'te gelecek.
const kok = document.querySelector<HTMLDivElement>('#uygulama');
if (!kok) throw new Error('#uygulama bulunamadı');

const renk = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h},32%,42%)`; };
const nufus = new Map<number, number>();
for (const u of OYNANABILIR_ULKELER) for (const [id, n] of eyaletNufuslariBin(u.anahtar)) nufus.set(id, n);
const milyon = (bin: number) => (bin / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 });

const yollar = HARITA.eyaletler.map(e => {
  const oynanabilir = e.ulke in OYNANABILIR;
  const dolgu = e.ulke === 'Turkey' ? '#b8433a' : oynanabilir ? renk(e.ulke) : '#3a4152';
  const bilgi = oynanabilir ? ` · ${milyon(nufus.get(e.id) ?? 0)} milyon · ${OYNANABILIR[e.ulke].ozellik.ad}` : ' · pasif';
  return `<path d="${e.yol}" fill="${dolgu}"><title>${e.ad} — ${HARITA.ulkeler[e.ulke].ad}${bilgi} · ${e.kaynaklar.join(', ')}</title></path>`;
}).join('');
const deniz = HARITA.deniz.map(([a, b]) => { const p = HARITA.eyaletler[a], q = HARITA.eyaletler[b]; return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`; }).join('');
const baskentler = OYNANABILIR_ULKELER.map(u => { const e = baskentEyaleti(u.anahtar); return `<circle cx="${e.x}" cy="${e.y}" r="3"><title>${u.baskent.ad} (${e.ad})</title></circle>`; }).join('');

kok.innerHTML = `
  <header class="baslik"><h1>HÂKİMİYET</h1><span>Sürüm ${__SURUM__} · ${HARITA.eyaletler.length} eyalet · ${OYNANABILIR_ULKELER.length} oynanabilir ülke · veri önizlemesi</span></header>
  <svg class="onizleme" viewBox="0 0 ${HARITA.genislik} ${HARITA.yukseklik}">
    <g class="eyalet">${yollar}</g><g class="deniz">${deniz}</g><g class="baskent">${baskentler}</g>
  </svg>`;
