import { describe, expect, it } from 'vitest';
import { raporYaz, simulasyon } from './denge';

describe('denge simülasyonu', () => {
  it('kısa Hızlı oyun hatasız biter ve rapor üretir', () => {
    const s = simulasyon('Turkey', 7, 'Hızlı', 25);
    expect(s.bitisTuru).toBeGreaterThan(0);
    expect(s.anliklar.length).toBeGreaterThan(2);
    expect(raporYaz([s])).toContain('# Denge simülasyonu');
  }, 60_000);
});
