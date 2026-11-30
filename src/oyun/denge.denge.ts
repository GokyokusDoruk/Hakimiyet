import { it } from 'vitest';
import { raporYaz, simulasyon } from './denge';

// npm run denge: 4 farklı başlangıçla 150 turluk oyunlar, rapor docs/DENGE.md
it('denge simülasyonu', async () => {
  const sonuclar = [['Turkey', 1], ['Turkey', 2], ['Germany', 3], ['Brazil', 4]].map(([u, t]) => simulasyon(u as string, t as number));
  // Node'un dosya modülü (projede @types/node yok; sadece bu araçta gerekiyor)
  const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as { writeFileSync(yol: URL, veri: string): void };
  fs.writeFileSync(new URL('../../docs/DENGE.md', import.meta.url), raporYaz(sonuclar));
});
