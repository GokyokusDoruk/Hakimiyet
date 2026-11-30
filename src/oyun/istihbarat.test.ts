import { describe, expect, it } from 'vitest';
import { yeniOyun, type OyunDurumu } from './durum';
import { turuBitir } from './tur';
import { isyanRiski, mutlulukHedefi } from './toplum';
import {
  ajanYuvasi, gorevBaslat, gorevIptal, gorevSuresi, gorunurlukFarki, orduYazisi, yakalanmaSansi,
} from './istihbarat';

const oyun = () => { const d = yeniOyun({ oyuncu: 'Turkey' }); for (const e of d.eyaletler) e.askereAlma = 0; return d; };
const turlar = (d: OyunDurumu, n: number) => { for (let i = 0; i < n; i++) d = turuBitir(d); return d; };

describe('görünürlük', () => {
  it('fark: benim seviyem − onunki; ordu kesin, yaklaşık ya da gizli', () => {
    const d = oyun();
    expect(gorunurlukFarki(d, 'Turkey', 'Greece')).toBe(0);
    expect(orduYazisi(d, 'Turkey', 'Greece', 44)).toBe('44B');
    d.ulkeler.Greece.teknoloji.istihbarat = 1;
    expect(orduYazisi(d, 'Turkey', 'Greece', 44)).toBe('~40B');
    d.ulkeler.Greece.teknoloji.istihbarat = 2;
    expect(orduYazisi(d, 'Turkey', 'Greece', 44)).toBe('?');
    expect(gorunurlukFarki(d, 'Turkey', 'Turkey')).toBeGreaterThan(10);
  });
});

describe('ajan görevleri', () => {
  it('yuva: 1 + İstihbarat seviyesi; süre Cep Telefonu ile kısalır', () => {
    const d = oyun();
    expect(ajanYuvasi(d, 'Turkey')).toBe(1);
    gorevBaslat(d, 'Turkey', 'koruma', d.ulkeler.Turkey.baskent);
    expect(() => gorevBaslat(d, 'Turkey', 'karisiklik', d.ulkeler.Greece.baskent)).toThrow('yuvası');
    d.ulkeler.Turkey.teknoloji.istihbarat = 1;
    gorevBaslat(d, 'Turkey', 'karisiklik', d.ulkeler.Greece.baskent);
    expect(gorevSuresi(d, 'Turkey')).toBe(5);
    d.ulkeler.Turkey.teknoloji['refah/Cep Telefonu'] = 2;
    expect(gorevSuresi(d, 'Turkey')).toBe(3);
  });

  it('hedef kuralları', () => {
    const d = oyun();
    d.ulkeler.Turkey.teknoloji.istihbarat = 3;
    expect(() => gorevBaslat(d, 'Turkey', 'koruma', d.ulkeler.Greece.baskent)).toThrow('kendi');
    expect(() => gorevBaslat(d, 'Turkey', 'karisiklik', d.ulkeler.Turkey.baskent)).toThrow('rakip');
    expect(() => gorevBaslat(d, 'Turkey', 'teknoloji', 'Greece')).toThrow('ileride değil');
  });

  it('CounterSpy mutluluk ve bağlılığı artırır, riski düşürür', () => {
    const d = oyun();
    const e = d.eyaletler[d.ulkeler.Turkey.baskent];
    const mutluluk = mutlulukHedefi(d, e).hedef;
    e.mutluluk = 20;
    const risk = isyanRiski(d, d.eyaletler.find(x => x.sahip === 'Turkey' && x.id !== e.id)!);
    const diger = d.eyaletler.find(x => x.sahip === 'Turkey' && x.id !== e.id)!;
    gorevBaslat(d, 'Turkey', 'koruma', diger.id);
    expect(mutlulukHedefi(d, diger).hedef).toBe(mutluluk + 5);
    expect(isyanRiski(d, diger)).toBeLessThanOrEqual(risk);
  });

  it('karışıklık hedefin mutluluğunu düşürür, riskini artırır; yakalanma şansı CounterSpy ile artar', () => {
    let d = oyun();
    const hedef = d.eyaletler.find(e => e.sahip === 'Greece' && e.id !== d.ulkeler.Greece.baskent)!.id;
    d.eyaletler[hedef].binalar.karakol = 0; // risk 0'ın altına kırpılmasın
    const risk = isyanRiski(d, d.eyaletler[hedef]);
    const g = gorevBaslat(d, 'Turkey', 'karisiklik', hedef);
    expect(isyanRiski(d, d.eyaletler[hedef])).toBe(risk + 15);
    const sans = yakalanmaSansi(d, g);
    d.ulkeler.Greece.teknoloji.istihbarat = 1;
    gorevBaslat(d, 'Greece', 'koruma', hedef);
    expect(yakalanmaSansi(d, g)).toBeGreaterThan(sans + 0.3);
    const mutluluk = d.eyaletler[hedef].mutluluk;
    d.gorevler = d.gorevler.filter(x => x.sahip === 'Turkey');
    d = turuBitir(d);
    const sonra = d.eyaletler[hedef].mutluluk;
    expect(d.gorevler.length === 0 || sonra < mutluluk).toBe(true); // ya yakalandı ya mutluluk düştü
  });

  it('teknoloji çal: görev sonunda ileride olunan bir teknoloji +1', () => {
    let d = oyun();
    d.ulkeler.Greece.teknoloji.askeri = 3;
    d.ulkeler.Turkey.teknoloji.istihbarat = 5; // yakalanma en düşük
    gorevBaslat(d, 'Turkey', 'teknoloji', 'Greece');
    let calindi = false;
    for (let deneme = 0; deneme < 5 && !calindi; deneme++) {
      d = turlar(d, 5);
      calindi = (d.ulkeler.Turkey.teknoloji.askeri ?? 0) === 1;
      if (!calindi && !d.gorevler.length) gorevBaslat(d, 'Turkey', 'teknoloji', 'Greece');
    }
    expect(calindi).toBe(true);
  });

  it('iptal yuvayı boşaltır', () => {
    const d = oyun();
    const g = gorevBaslat(d, 'Turkey', 'koruma', d.ulkeler.Turkey.baskent);
    gorevIptal(d, 'Turkey', g.id);
    expect(d.gorevler).toHaveLength(0);
  });
});
