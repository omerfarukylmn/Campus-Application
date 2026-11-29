import { formatDateTimeTr } from '@kampus/shared';
import type {
  CommentTargetType,
  ReportPreview,
  ReportReason,
  ReportStatus,
  ReportTargetType,
} from './api';

export const REASON_LABELS: Record<ReportReason, string> = {
  INSULT: 'Hakaret',
  SPAM: 'Spam / reklam',
  MISINFORMATION: 'Yanlış bilgi',
  PERSONAL_INFO: 'Kişisel bilgi',
  OTHER: 'Diğer',
};

export const REASON_COLORS: Record<ReportReason, string> = {
  INSULT: 'red',
  SPAM: 'orange',
  MISINFORMATION: 'gold',
  PERSONAL_INFO: 'purple',
  OTHER: 'default',
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  OPEN: 'İnceleme bekliyor',
  ACTIONED: 'İçerik kaldırıldı',
  DISMISSED: 'Sorun yok',
};

export const REPORT_STATUS_COLORS: Record<ReportStatus, string> = {
  OPEN: 'gold',
  ACTIONED: 'red',
  DISMISSED: 'green',
};

export const REPORT_TARGET_LABELS: Record<ReportTargetType, string> = {
  COMMENT: 'Yorum',
  REPLY: 'Yorum cevabı',
  LISTING: 'İlan',
};

export const COMMENT_TARGET_LABELS: Record<CommentTargetType, string> = {
  MEAL: 'Yemek',
  EVENT: 'Etkinlik',
  PLACE: 'Mekân',
  DORM: 'Yurt',
  BUSINESS: 'İşletme',
  TOUR: 'Tur',
};

export const STATE_LABELS: Record<ReportPreview['state'], string> = {
  VISIBLE: 'Yayında',
  HIDDEN: 'Kaldırıldı',
  DELETED: 'Yazarı sildi',
};

export const STATE_COLORS: Record<ReportPreview['state'], string> = {
  VISIBLE: 'green',
  HIDDEN: 'red',
  DELETED: 'default',
};

/** Yorumdaki "Neleri beğendin?" etiketleri (packages/shared → COMMENT_TAGS) */
export const TAG_LABELS: Record<string, string> = {
  TASTE: 'Lezzet',
  PORTION: 'Porsiyon',
  HOT: 'Sıcak servis',
  VARIETY: 'Çeşit',
  PRICE: 'Uygun fiyat',
  ORGANIZATION: 'Organizasyon',
  CONTENT: 'İçerik',
  SPEAKERS: 'Konuşmacılar',
  VENUE: 'Mekân',
  ATMOSPHERE: 'Ortam',
  CLEAN: 'Temizlik',
  QUIET: 'Sessizlik',
  STAFF: 'Güler yüz',
  ACCESSIBLE: 'Erişilebilirlik',
  TRANSPORT: 'Ulaşım',
  FOOD: 'Yemek',
  INTERNET: 'İnternet',
  SECURITY: 'Güvenlik',
  QUALITY: 'Kalite',
  GUIDE: 'Rehber',
  ROUTE: 'Rota',
  INFORMATIVE: 'Bilgilendirici',
};

/** Kaldırma penceresindeki hazır gerekçeler (yazara bu metin gider) */
export const HIDE_REASON_PRESETS = [
  'Hakaret ve kişilik haklarına saldırı içeriyor.',
  'Reklam ve satış içeriği yasaktır.',
  'Kişisel bilgi (telefon, adres, numara) paylaşımı yasaktır.',
  'Yanıltıcı bilgi içeriyor.',
  'Konuyla ilgisiz içerik.',
];

export const formatDate = (iso: string | null | undefined) => (iso ? formatDateTimeTr(iso) : '—');
