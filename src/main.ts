import './arayuz/stil.css';

// G1: boş açılış ekranı. Harita G2'de gelecek.
const kok = document.querySelector<HTMLDivElement>('#uygulama');
if (!kok) throw new Error('#uygulama bulunamadı');

kok.innerHTML = `
  <main class="acilis">
    <h1>HÂKİMİYET</h1>
    <p>Sıra tabanlı büyük strateji. Ocak 2000, dünya haritası, 100 ülke.</p>
    <span class="surum">Sürüm ${__SURUM__}</span>
  </main>`;
