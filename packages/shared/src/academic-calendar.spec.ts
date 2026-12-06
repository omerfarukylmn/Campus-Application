import { describe, expect, it } from 'vitest';
import {
  type AcademicEventLike,
  academicOverview,
  academicYearOf,
  daysBetween,
  formatDateRangeTr,
  istanbulToday,
  isReminderDue,
} from './academic-calendar.js';

const ev = (
  kind: AcademicEventLike['kind'],
  title: string,
  startDate: string,
  endDate = startDate,
  extra: Partial<AcademicEventLike> = {},
): AcademicEventLike => ({
  kind,
  term: 'FALL',
  title,
  startDate,
  endDate,
  estimated: false,
  ...extra,
});

// Fırat Üniversitesi 2026-2027 güz yarıyılından bir kesit
const events = [
  ev('TERM', 'Ders dönemi', '2026-09-21', '2026-12-31'),
  ev('MIDTERM', 'Ara sınavlar', '2026-11-09', '2026-11-29', { estimated: true }),
  ev('MAKEUP', 'Mazeret sınavları', '2026-12-14', '2026-12-27', { estimated: true }),
  ev('HOLIDAY', 'Yılbaşı', '2027-01-01', '2027-01-01', { term: null }),
  ev('FINAL', 'Final sınavları', '2027-01-04', '2027-01-17'),
  ev('RESIT', 'Bütünleme sınavları', '2027-01-25', '2027-01-31'),
];

describe('akademik takvim özeti', () => {
  it('5 Aralık 2026: 11. hafta, %74, derslerin bitmesine 26 gün (örnek ekranla aynı)', () => {
    const o = academicOverview(events, '2026-12-05');
    expect(o.term).toMatchObject({ term: 'FALL', week: 11, totalWeeks: 15, daysLeft: 26 });
    expect(Math.round((o.term?.progress ?? 0) * 100)).toBe(74);
    expect(o.phase).toBe('CLASSES');
    expect(o.nextExam).toMatchObject({ daysUntil: 9, ongoing: false });
    expect(o.nextExam?.event.title).toBe('Mazeret sınavları');
    expect(o.nextHoliday).toMatchObject({ daysUntil: 27 });
    expect(o.nextFinal).toMatchObject({ daysUntil: 30 });
    expect(o.upcoming.map((c) => c.event.title)).toEqual([
      'Mazeret sınavları',
      'Yılbaşı',
      'Final sınavları',
      'Bütünleme sınavları',
    ]);
  });

  it('süren sınav "0 gün, sürüyor" olur; finallerde dönem dışı ve sınav haftası', () => {
    const o = academicOverview(events, '2027-01-06');
    expect(o.term).toBeNull();
    expect(o.phase).toBe('EXAMS');
    expect(o.nextExam).toMatchObject({ daysUntil: 0, ongoing: true });
    expect(o.nextExam?.event.title).toBe('Final sınavları');
  });

  it('dönem arasında tatil; geçmiş kayıtlar listede yok', () => {
    const o = academicOverview(events, '2027-02-02');
    expect(o.phase).toBe('BREAK');
    expect(o.upcoming).toEqual([]);
    expect(o.nextExam).toBeNull();
  });

  it('ilk ve son gün sınırları', () => {
    expect(academicOverview(events, '2026-09-21').term).toMatchObject({ week: 1 });
    expect(academicOverview(events, '2026-12-31').term).toMatchObject({ week: 15, daysLeft: 0 });
  });
});

describe('takvim yardımcıları', () => {
  it('İstanbul günü, gün farkı ve akademik yıl', () => {
    expect(istanbulToday(new Date('2026-12-05T21:30:00Z'))).toBe('2026-12-06');
    expect(daysBetween('2026-12-05', '2027-01-04')).toBe(30);
    expect(academicYearOf('2026-12-06')).toBe('2026-2027');
    expect(academicYearOf('2027-06-01')).toBe('2026-2027');
    expect(academicYearOf('2027-09-01')).toBe('2027-2028');
  });

  it('hatırlatma: bir gün önce 10:00 (İstanbul) itibaren; tahmini ve tatile gitmez', () => {
    const final = ev('FINAL', 'Final sınavları', '2027-01-04', '2027-01-17');
    expect(isReminderDue(final, new Date('2027-01-03T06:59:00Z'))).toBe(false); // 09:59
    expect(isReminderDue(final, new Date('2027-01-03T07:00:00Z'))).toBe(true); // 10:00
    expect(isReminderDue(final, new Date('2027-01-04T12:00:00Z'))).toBe(true); // başladığı gün
    expect(isReminderDue(final, new Date('2027-01-05T12:00:00Z'))).toBe(false);
    expect(
      isReminderDue(
        ev('MAKEUP', 'M', '2026-12-14', '2026-12-27', { estimated: true }),
        new Date('2026-12-13T09:00:00Z'),
      ),
    ).toBe(false);
    expect(
      isReminderDue(ev('HOLIDAY', 'Yılbaşı', '2027-01-01'), new Date('2026-12-31T09:00:00Z')),
    ).toBe(false);
  });
});

describe('tarih aralığı yazımı', () => {
  it('tek gün, aynı ay, ay ve yıl aşan aralık', () => {
    expect(formatDateRangeTr('2027-01-01')).toBe('1 Ocak, Cuma');
    expect(formatDateRangeTr('2026-12-14', '2026-12-27')).toBe('14–27 Aralık');
    expect(formatDateRangeTr('2026-10-28', '2026-10-29')).toBe('28–29 Ekim');
    expect(formatDateRangeTr('2027-05-31', '2027-06-13')).toBe('31 Mayıs – 13 Haziran');
    expect(formatDateRangeTr('2026-12-28', '2027-01-03', { withYear: true })).toBe(
      '28 Aralık 2026 – 3 Ocak 2027',
    );
    expect(formatDateRangeTr('2027-01-04', '2027-01-17', { withYear: true })).toBe(
      '4–17 Ocak 2027',
    );
  });
});
