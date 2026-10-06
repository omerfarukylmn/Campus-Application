import { istanbulDayStart, rangeOf } from './date-range.js';

// 6 Ekim 2026 salı, İstanbul 18:00
const tuesday = new Date('2026-10-06T15:00:00Z');

describe('rangeOf', () => {
  it('bugün: şimdiden İstanbul gece yarısına', () => {
    expect(rangeOf('today', tuesday)).toEqual({
      from: tuesday,
      to: new Date('2026-10-06T21:00:00Z'),
    });
  });

  it('hafta içi hafta sonu: cumartesi 00:00 – pazartesi 00:00 (İstanbul)', () => {
    expect(rangeOf('weekend', tuesday)).toEqual({
      from: new Date('2026-10-09T21:00:00Z'),
      to: new Date('2026-10-11T21:00:00Z'),
    });
  });

  it('cumartesi günü hafta sonu şimdiden başlar', () => {
    const saturday = new Date('2026-10-10T09:00:00Z');
    expect(rangeOf('weekend', saturday)).toEqual({
      from: saturday,
      to: new Date('2026-10-11T21:00:00Z'),
    });
  });

  it('hafta ve ay sabit uzunlukta', () => {
    expect(rangeOf('week', tuesday).to.getTime() - tuesday.getTime()).toBe(7 * 86_400_000);
    expect(rangeOf('month', tuesday).to.getTime() - tuesday.getTime()).toBe(30 * 86_400_000);
  });

  it('İstanbul gün başlangıcı gece 03:00 UTC değil 21:00 UTC (önceki gün)', () => {
    expect(istanbulDayStart(new Date('2026-10-06T22:30:00Z'))).toEqual(
      new Date('2026-10-06T21:00:00Z'),
    );
  });
});
