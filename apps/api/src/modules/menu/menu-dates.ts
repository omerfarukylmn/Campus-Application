import type { IsoDate } from '@kampus/shared';

/** İstanbul UTC+3 (2016'dan beri yaz saati uygulaması yok) */
const OFFSET = 3 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

/** Anın İstanbul'daki takvim günü: "2026-11-23" */
export function istanbulYmd(date: Date): IsoDate {
  return new Date(date.getTime() + OFFSET).toISOString().slice(0, 10);
}

/** İstanbul'da günün kaçıncı dakikası (10:30 → 630) */
export function istanbulMinutes(date: Date): number {
  const local = new Date(date.getTime() + OFFSET);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
}

/** "2026-11-23" geçerli bir takvim günü mü */
export function isValidYmd(ymd: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  const date = new Date(`${ymd}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === ymd;
}

/** Prisma @db.Date alanına yazılacak değer (UTC gece yarısı) */
export const ymdToDb = (ymd: IsoDate): Date => new Date(`${ymd}T00:00:00Z`);

/** @db.Date alanından okunan değer → "2026-11-23" */
export const dbToYmd = (date: Date): IsoDate => date.toISOString().slice(0, 10);

export const addDays = (ymd: IsoDate, days: number): IsoDate =>
  dbToYmd(new Date(ymdToDb(ymd).getTime() + days * DAY));

/** Haftanın günü: 1 pazartesi … 7 pazar */
export function weekdayOf(ymd: IsoDate): number {
  const day = ymdToDb(ymd).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Günün içinde bulunduğu haftanın pazartesisi */
export const weekStartOf = (ymd: IsoDate): IsoDate => addDays(ymd, 1 - weekdayOf(ymd));
