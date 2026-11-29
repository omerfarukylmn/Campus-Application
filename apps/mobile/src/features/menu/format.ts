import type { IsoDate } from '@kampus/shared';

/** Menü tarihleri — Sahibi: Üye 5. Tarihler takvim günüdür ("2026-11-23"); saat dilimi yok. */
const dayMonth = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
});

/** "23" */
export const dayNumber = (date: IsoDate) => String(Number(date.slice(8, 10)));

/** "23 Kas" */
export const formatDayMonth = (date: IsoDate) => dayMonth.format(new Date(`${date}T00:00:00Z`));

/** "23–29 Kas" veya "30 Kas – 6 Ara" */
export function formatWeekRange(start: IsoDate, end: IsoDate): string {
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  return sameMonth
    ? `${dayNumber(start)}–${formatDayMonth(end)}`
    : `${formatDayMonth(start)} – ${formatDayMonth(end)}`;
}

export const shiftDays = (date: IsoDate, days: number): IsoDate =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** "11:30–14:00" → bitişin dakika karşılığı (840) */
export function endMinutes(hours: string): number {
  const end = hours.split(/[–-]/)[1]?.trim() ?? '23:59';
  const [h, m] = end.split(':').map(Number);
  return (h ?? 23) * 60 + (m ?? 59);
}

/** Şu anın İstanbul'daki dakikası */
export function istanbulMinutesNow(now = Date.now()): number {
  const local = new Date(now + 3 * 3_600_000);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
}

/** İstanbul'da bugünün tarihi: "2026-10-17" (Türkiye sürekli UTC+3) */
export const istanbulToday = (now = Date.now()): IsoDate =>
  new Date(now + 3 * 3_600_000).toISOString().slice(0, 10) as IsoDate;
