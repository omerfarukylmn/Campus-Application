/**
 * İlan kuralları — Sahibi: Üye 7
 * Değerler apps/api/prisma/schema/listings.prisma içindeki enum'larla birebir aynıdır.
 * Ekrandaki adlar mobilde listings.kinds.<DEĞER>, listings.conditions.<DEĞER> ...
 */

/** ITEM: ev eşyası, kitap, elektronik · ROOMMATE: ev arkadaşı · LOST: kayıp ya da bulunan eşya */
export const LISTING_KINDS = ['ITEM', 'ROOMMATE', 'LOST'] as const;
export type ListingKind = (typeof LISTING_KINDS)[number];

/** Eşyanın durumu (yalnızca ITEM) */
export const ITEM_CONDITIONS = ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR'] as const;
export type ItemCondition = (typeof ITEM_CONDITIONS)[number];

/** Kayıp eşya ilanı: kaybettim / buldum (yalnızca LOST) */
export const LOST_TYPES = ['LOST', 'FOUND'] as const;
export type LostType = (typeof LOST_TYPES)[number];

/** Ev arkadaşı ilanında aranan kişi (yalnızca ROOMMATE) */
export const ROOMMATE_GENDERS = ['FEMALE', 'MALE', 'ANY'] as const;
export type RoommateGender = (typeof ROOMMATE_GENDERS)[number];

/** İlan sahibine nasıl ulaşılır. EMAIL: hesabın üniversite e-postası */
export const CONTACT_METHODS = ['PHONE', 'WHATSAPP', 'EMAIL'] as const;
export type ContactMethod = (typeof CONTACT_METHODS)[number];

/**
 * İlanın durumu (sunucu hesaplar): ACTIVE yayında · CLOSED sahibi kapattı (satıldı, bulundu ...)
 * · EXPIRED süresi doldu · REMOVED moderatör kaldırdı
 */
export const LISTING_STATUSES = ['ACTIVE', 'CLOSED', 'EXPIRED', 'REMOVED'] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const LISTING_RULES = {
  TITLE_MIN: 5,
  TITLE_MAX: 80,
  DESCRIPTION_MAX: 1000,
  LOCATION_MIN: 3,
  LOCATION_MAX: 80,
  PHOTOS_MAX: 5,
  /** Eşya ilanında en az bir fotoğraf */
  ITEM_PHOTOS_MIN: 1,
  /** Fiyat üst sınırı (kuruş): 1.000.000 TL — yazım hatasını yakalamak için */
  PRICE_MAX_KURUS: 100_000_000,
  /** Yayın süresi; dolunca "Yeniden yayınla" ile uzatılır */
  DURATION_DAYS: 30,
  /** Süre dolmadan bu kadar gün önce sahibine hatırlatma gider */
  EXPIRY_REMINDER_DAYS: 2,
  /** Bir kişinin aynı anda en fazla yayında ilanı */
  ACTIVE_MAX_PER_USER: 10,
} as const;
