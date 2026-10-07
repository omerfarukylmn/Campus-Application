import { describe, expect, it } from 'vitest';
import { distanceMeters, formatDistanceTr, routeMeters, walkingMinutes } from './places.js';

describe('distanceMeters', () => {
  it('aynı nokta 0, yaklaşık 111 m / 0,001 derece enlem', () => {
    const a = { lat: 38.6775, lng: 39.1975 };
    expect(distanceMeters(a, a)).toBe(0);
    expect(distanceMeters(a, { lat: 38.6785, lng: 39.1975 })).toBe(111);
  });

  it('rota uzunluğu ardışık mesafelerin toplamı', () => {
    const p = [
      { lat: 38.6775, lng: 39.1975 },
      { lat: 38.6785, lng: 39.1975 },
      { lat: 38.6795, lng: 39.1975 },
    ];
    expect(routeMeters(p)).toBe(222);
    expect(routeMeters(p.slice(0, 1))).toBe(0);
  });
});

describe('formatDistanceTr / walkingMinutes', () => {
  it('kısa mesafe metre, uzun mesafe kilometre', () => {
    expect(formatDistanceTr(287)).toBe('290 m');
    expect(formatDistanceTr(2140)).toBe('2,1 km');
    expect(formatDistanceTr(3000)).toBe('3 km');
  });

  it('yürüme süresi en az 1 dakika', () => {
    expect(walkingMinutes(10)).toBe(1);
    expect(walkingMinutes(320)).toBe(4);
  });
});
