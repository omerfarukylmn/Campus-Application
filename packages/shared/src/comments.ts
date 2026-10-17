import type { TargetType } from './enums.js';

/**
 * Yorum, puan ve şikayet kuralları. Sahibi: Üye 6
 * Backend doğrulaması, mobil form ve panel aynı sınırları buradan okur.
 */
export const COMMENT_RULES = {
  BODY_MAX: 500,
  /** Puan verilmeden yazılan yorumun (ör. etkinlik) en kısa hali */
  BODY_MIN: 2,
  RATING_MIN: 1,
  RATING_MAX: 5,
  TAGS_MAX: 6,
  /** Detay ekranlarındaki önizlemede gösterilen yorum sayısı */
  PREVIEW_LIMIT: 2,
  /** Yoruma yazılan cevap (tek seviye) */
  REPLY_MIN: 2,
  REPLY_MAX: 500,
  /** Yorum listesinde her yorumla birlikte gelen en fazla cevap; fazlası GET /comments/:id/replies */
  REPLIES_INCLUDED: 20,
} as const;

/**
 * Yorum yapılabilen kayıt türleri (her biri kendi modülünde bir hedef sağlayıcısı kaydeder).
 * MEAL: yemekhane yemeği (menu modülü, Dish) · BUSINESS: kampanya veren işletme (campaigns modülü).
 */
export const COMMENT_TARGETS = [
  'MEAL',
  'EVENT',
  'PLACE',
  'DORM',
  'BUSINESS',
  'TOUR',
] as const satisfies readonly TargetType[];
export type CommentTargetType = (typeof COMMENT_TARGETS)[number];

/** Puanı isteğe bağlı olanlar; diğerlerinde puan zorunlu. Puansız yorumda metin zorunludur. */
export const RATING_OPTIONAL_TARGETS: readonly CommentTargetType[] = ['EVENT'];

export const COMMENT_SORTS = ['new', 'helpful', 'high', 'low'] as const;
export type CommentSort = (typeof COMMENT_SORTS)[number];

/**
 * "Neleri beğendin?" etiketleri. Ekrandaki adları mobilde comments.tags.<ANAHTAR>,
 * panelde pages/moderation/labels.ts içindedir.
 */
export const COMMENT_TAGS: Record<CommentTargetType, readonly string[]> = {
  MEAL: ['TASTE', 'PORTION', 'HOT', 'VARIETY', 'PRICE'],
  EVENT: ['ORGANIZATION', 'CONTENT', 'SPEAKERS', 'VENUE', 'ATMOSPHERE'],
  PLACE: ['CLEAN', 'QUIET', 'STAFF', 'PRICE', 'ACCESSIBLE'],
  DORM: ['CLEAN', 'TRANSPORT', 'FOOD', 'INTERNET', 'SECURITY', 'QUIET'],
  BUSINESS: ['PRICE', 'STAFF', 'QUALITY'],
  TOUR: ['GUIDE', 'ROUTE', 'INFORMATIVE'],
};

/** Şikayet edilebilen kayıt türleri: yorum, yoruma yazılan cevap ve ilan */
export const REPORT_TARGETS = [
  'COMMENT',
  'REPLY',
  'LISTING',
] as const satisfies readonly TargetType[];
export type ReportTargetType = (typeof REPORT_TARGETS)[number];

/** Değerler reports.prisma → ReportReason ile birebir aynıdır (reports.service.spec denetler) */
export const REPORT_REASONS = [
  'INSULT',
  'SPAM',
  'MISINFORMATION',
  'PERSONAL_INFO',
  'OTHER',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_RULES = {
  NOTE_MAX: 500,
  /** "Diğer" seçilince açıklama zorunlu ve en az bu kadar */
  OTHER_NOTE_MIN: 10,
  /** Bu kadar farklı kişi şikayet edince içerik moderatör bakana kadar kendiliğinden gizlenir */
  AUTO_HIDE_THRESHOLD: 5,
  /** Moderatörün içerik kaldırma gerekçesi (yazara gider) */
  REASON_MIN: 10,
  REASON_MAX: 300,
} as const;
