import { formatDateTimeTr } from '@kampus/shared';
import type { AnnouncementCategory, AnnouncementStatus } from './api';

export const CATEGORY_LABELS: Record<AnnouncementCategory, string> = {
  ACADEMIC: 'Akademik',
  CAMPUS: 'Kampüs',
  DINING: 'Yemekhane',
  CAREER: 'Kariyer',
  TRANSPORT: 'Ulaşım',
};

export const CATEGORY_COLORS: Record<AnnouncementCategory, string> = {
  ACADEMIC: 'red',
  CAMPUS: 'blue',
  DINING: 'orange',
  CAREER: 'green',
  TRANSPORT: 'purple',
};

export const STATUS_LABELS: Record<AnnouncementStatus, string> = {
  DRAFT: 'Taslak',
  SCHEDULED: 'Zamanlandı',
  PUBLISHED: 'Yayında',
  EXPIRED: 'Süresi doldu',
};

export const STATUS_COLORS: Record<AnnouncementStatus, string> = {
  DRAFT: 'default',
  SCHEDULED: 'gold',
  PUBLISHED: 'green',
  EXPIRED: 'default',
};

/** Sık kullanılan birimler (birim alanında öneri olarak çıkar) */
export const UNIT_SUGGESTIONS = [
  'Öğrenci İşleri',
  'Rektörlük',
  'SKS Daire Başkanlığı',
  'Kütüphane ve Dokümantasyon',
  'Kariyer Merkezi',
  'Dış İlişkiler Ofisi',
  'Ulaşım Birimi',
  'Bilgi İşlem',
];

export const formatDate = (iso: string | null | undefined) => (iso ? formatDateTimeTr(iso) : '—');

/** ISO → <input type="datetime-local"> değeri (tarayıcının saat diliminde) */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** <input type="datetime-local"> değeri → ISO (UTC); boşsa null */
export function fromLocalInput(value: string | undefined): string | null {
  return value ? new Date(value).toISOString() : null;
}
