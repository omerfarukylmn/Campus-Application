import { formatDateTimeTr } from '@kampus/shared';
import type { ApprovalStatus, EventCategory } from './api';

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  CONCERT: 'Konser',
  TALK: 'Söyleşi',
  SPORTS: 'Spor',
  TRIP: 'Gezi',
  WORKSHOP: 'Atölye',
  THEATER: 'Tiyatro',
  SOCIAL: 'Buluşma',
  OTHER: 'Diğer',
};

export const STATUS_LABELS: Record<ApprovalStatus, string> = {
  DRAFT: 'Taslak',
  PENDING: 'Onay bekliyor',
  APPROVED: 'Onaylandı',
  REJECTED: 'Reddedildi',
};

export const STATUS_COLORS: Record<ApprovalStatus, string> = {
  DRAFT: 'default',
  PENDING: 'gold',
  APPROVED: 'green',
  REJECTED: 'red',
};

export const formatDate = (iso: string | null | undefined) => (iso ? formatDateTimeTr(iso) : '—');

/** "22 Kas 2026 19:00 – 22:00" (aynı gün) veya iki tam tarih */
export function formatSpan(startsAt: string, endsAt: string): string {
  const start = formatDateTimeTr(startsAt);
  const end = formatDateTimeTr(endsAt);
  const day = (text: string) => text.split(' ').slice(0, 3).join(' ');
  return day(start) === day(end) ? `${start} – ${end.split(' ').pop()}` : `${start} – ${end}`;
}
