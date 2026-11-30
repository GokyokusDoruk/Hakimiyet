// Denge simülasyonunu çalıştırır ve docs/DENGE.md raporunu yazar: npm run denge
import { spawnSync } from 'node:child_process';
const r = spawnSync('npx', ['vitest', 'run'], { stdio: 'inherit', shell: true, env: { ...process.env, DENGE: '1' } });
process.exit(r.status ?? 1);
