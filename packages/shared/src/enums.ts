/**
 * Ortak enum'lar. Değerler apps/api/prisma/schema/base.prisma içindeki enum'larla BİREBİR aynıdır;
 * apps/api/src/common/enums.spec.ts testi bunu kontrol eder. Yeni değer eklemek için Üye 2'ye
 * değişiklik talebi açın; iki dosya aynı PR'da değişir.
 */

export const Role = {
  GUEST: 'GUEST',
  STUDENT: 'STUDENT',
  COMMUNITY_MANAGER: 'COMMUNITY_MANAGER',
  BUSINESS: 'BUSINESS',
  MODERATOR: 'MODERATOR',
  ADMIN: 'ADMIN',
  /** Üniversite personeli (akademik/idari): yemekhanede personel fiyatı, profilde rozet */
  STAFF: 'STAFF',
  /** Özel yurdun yetkilisi: kendi yurdunun bilgi ve fiyat güncellemesini onaya gönderir */
  DORM_MANAGER: 'DORM_MANAGER',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

/** Onaya düşen kayıtların (etkinlik, kampanya, işletme) ortak durum makinesi. */
export const ApprovalStatus = {
  DRAFT: 'DRAFT',
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;
export type ApprovalStatus = (typeof ApprovalStatus)[keyof typeof ApprovalStatus];

/** Yorum, puan ve şikayetin bağlanabildiği kayıt türleri. MEAL: yemekhane yemeği (Dish). */
export const TargetType = {
  MEAL: 'MEAL',
  EVENT: 'EVENT',
  PLACE: 'PLACE',
  DORM: 'DORM',
  LISTING: 'LISTING',
  CAMPAIGN: 'CAMPAIGN',
  /** İşletme (kampanya sahibi); puan ve yorumlar işletmeye bağlanır */
  BUSINESS: 'BUSINESS',
  TOUR: 'TOUR',
  COMMENT: 'COMMENT',
} as const;
export type TargetType = (typeof TargetType)[keyof typeof TargetType];
