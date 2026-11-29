import { describe, expect, it } from 'vitest';
import { sinirla, yuvarla } from './sayi';

describe('yuvarla', () => {
  it('en yakın tam sayıya yuvarlar', () => {
    expect(yuvarla(2.4)).toBe(2);
    expect(yuvarla(2.6)).toBe(3);
  });
  it('tam ortayı yukarı yuvarlar', () => {
    expect(yuvarla(2.5)).toBe(3);
  });
  it('negatifleri büyüklüğüne göre yuvarlar', () => {
    expect(yuvarla(-2.5)).toBe(-3);
    expect(yuvarla(-2.4)).toBe(-2);
  });
  it('-0 üretmez', () => {
    expect(Object.is(yuvarla(-0.2), 0)).toBe(true);
  });
  it('geçersiz sayıyı reddeder', () => {
    expect(() => yuvarla(NaN)).toThrow();
  });
});

describe('sinirla', () => {
  it('aralık dışını sınıra çeker', () => {
    expect(sinirla(120, 0, 100)).toBe(100);
    expect(sinirla(-5, 0, 100)).toBe(0);
    expect(sinirla(40, 0, 100)).toBe(40);
  });
});
