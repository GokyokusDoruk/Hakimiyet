import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const paket = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  define: { __SURUM__: JSON.stringify(paket.version) },
  server: { port: 5173, host: true },
  test: {
    // DENGE=1 ile sadece uzun denge simülasyonu çalışır (npm run denge)
    include: process.env.DENGE ? ['src/**/*.denge.ts'] : ['src/**/*.test.ts'],
    testTimeout: process.env.DENGE ? 600_000 : 5_000,
  },
});
