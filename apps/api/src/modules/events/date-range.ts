import type { EventRange } from './dto/list-events-query.dto.js';

/** İstanbul UTC+3 (2016'dan beri yaz saati uygulaması yok) */
const OFFSET = 3 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

/** Verilen anın İstanbul'daki gününün başlangıcı (UTC olarak) */
export function istanbulDayStart(date: Date): Date {
  const local = new Date(date.getTime() + OFFSET);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - OFFSET);
}

/**
 * Süzgeç aralığı [from, to):
 * today: şimdiden gün sonuna · week: 7 gün · month: 30 gün
 * weekend: bu hafta sonu (cumartesi 00:00 – pazartesi 00:00; hafta sonundaysak şimdiden başlar)
 */
export function rangeOf(range: EventRange, now: Date): { from: Date; to: Date } {
  const today = istanbulDayStart(now);
  switch (range) {
    case 'today':
      return { from: now, to: new Date(today.getTime() + DAY) };
    case 'week':
      return { from: now, to: new Date(now.getTime() + 7 * DAY) };
    case 'month':
      return { from: now, to: new Date(now.getTime() + 30 * DAY) };
    case 'weekend': {
      const weekday = new Date(now.getTime() + OFFSET).getUTCDay(); // 0 pazar, 6 cumartesi
      if (weekday === 6 || weekday === 0) {
        const daysLeft = weekday === 6 ? 2 : 1;
        return { from: now, to: new Date(today.getTime() + daysLeft * DAY) };
      }
      const saturday = new Date(today.getTime() + (6 - weekday) * DAY);
      return { from: saturday, to: new Date(saturday.getTime() + 2 * DAY) };
    }
  }
}
