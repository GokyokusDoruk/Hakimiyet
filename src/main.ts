import './arayuz/stil.css';
import { HARITA } from './veri/harita';

// G2 önizlemesi: harita verisinin doğru üretildiğini gözle görmek için düz çizim.
// Etkileşimli harita (kaydırma, yakınlaştırma, seçim) G5'te gelecek.
const kok = document.querySelector<HTMLDivElement>('#uygulama');
if (!kok) throw new Error('#uygulama bulunamadı');

const renk = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h},32%,42%)`; };
const yollar = HARITA.eyaletler.map(e => `<path d="${e.yol}" fill="${e.ulke === 'Turkey' ? '#b8433a' : renk(e.ulke)}"><title>${e.ad} — ${HARITA.ulkeler[e.ulke].ad} · ${e.kaynaklar.join(', ')}</title></path>`).join('');
const deniz = HARITA.deniz.map(([a, b]) => { const p = HARITA.eyaletler[a], q = HARITA.eyaletler[b]; return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`; }).join('');

kok.innerHTML = `
  <header class="baslik"><h1>HÂKİMİYET</h1><span>Sürüm ${__SURUM__} · ${HARITA.eyaletler.length} eyalet · harita önizlemesi</span></header>
  <svg class="onizleme" viewBox="0 0 ${HARITA.genislik} ${HARITA.yukseklik}">
    <g class="eyalet">${yollar}</g><g class="deniz">${deniz}</g>
  </svg>`;
