import {
  addDays,
  istanbulMinutes,
  istanbulYmd,
  isValidYmd,
  weekdayOf,
  weekStartOf,
} from './menu-dates.js';

describe('menü tarihleri (İstanbul)', () => {
  it('UTC 21:30 İstanbul’da ertesi gün', () => {
    expect(istanbulYmd(new Date('2026-11-22T21:30:00Z'))).toBe('2026-11-23');
    expect(istanbulYmd(new Date('2026-11-22T20:59:00Z'))).toBe('2026-11-22');
    expect(istanbulMinutes(new Date('2026-11-23T07:30:00Z'))).toBe(630);
  });

  it('haftanın pazartesisi ve gün numarası', () => {
    expect(weekdayOf('2026-11-23')).toBe(1);
    expect(weekdayOf('2026-11-29')).toBe(7);
    expect(weekStartOf('2026-11-29')).toBe('2026-11-23');
    expect(weekStartOf('2026-11-23')).toBe('2026-11-23');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('geçersiz günleri ayırt eder', () => {
    expect(isValidYmd('2026-02-29')).toBe(false);
    expect(isValidYmd('2028-02-29')).toBe(true);
    expect(isValidYmd('2026-13-01')).toBe(false);
    expect(isValidYmd('23.11.2026')).toBe(false);
  });
});
