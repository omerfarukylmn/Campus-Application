import type { TFunction } from 'i18next';
import { ISO_DATE_PATTERN } from '@kampus/shared';

/** Sayacın yazısı: "Sürüyor", "Bugün", "Yarın", "8 gün sonra" */
export function relativeLabel(
  t: TFunction,
  c: { daysUntil: number; ongoing: boolean; event: { startDate: string; endDate: string } },
): string {
  if (c.ongoing) {
    return c.event.startDate === c.event.endDate ? t('calendar.today') : t('calendar.ongoing');
  }
  if (c.daysUntil === 0) return t('calendar.today');
  if (c.daysUntil === 1) return t('calendar.tomorrow');
  return t('calendar.inDays', { count: c.daysUntil });
}

/** Yazarken tarih maskesi: yalnızca rakam, "04.01.2027" */
export function formatDateInput(text: string): string {
  const d = text.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join('.');
}

/** "04.01.2027" → "2027-01-04"; eksik ya da olmayan tarihse null */
export function parseDateInput(text: string): string | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const ymd = `${match[3]}-${match[2]}-${match[1]}`;
  const date = new Date(`${ymd}T00:00:00Z`);
  return ISO_DATE_PATTERN.test(ymd) && date.toISOString().slice(0, 10) === ymd ? ymd : null;
}

/** "2027-01-04" → "04.01.2027" */
export const toDateInput = (ymd: string) => ymd.split('-').reverse().join('.');
