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
  /** Türkiye cep telefonu: 05xx xxx xx xx (boşluk, tire, parantez serbest) */
  PHONE_PATTERN: /^(\+?90)?0?5\d{9}$/,
} as const;

/** "0532 418 27 64" gibi yazılmış numarayı sadeleştirir: 05324182764; geçersizse null */
export function normalizeTrMobile(input: string): string | null {
  const digits = input.replace(/[\s()-]/g, '');
  if (!LISTING_RULES.PHONE_PATTERN.test(digits)) return null;
  const national = digits.replace(/^\+?90/, '').replace(/^0?/, '0');
  return national.length === 11 ? national : null;
}

/** 05324182764 → "0532 418 27 64" */
export function formatTrMobile(phone: string): string {
  const d = phone.replace(/\D/g, '');
  if (d.length !== 11) return phone;
  return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}`;
}

/**
 * Yazarken telefon maskesi: yalnızca rakam kalır, en fazla 11 hane (05xx xxx xx xx).
 * "+90 532…" ya da "532…" yapıştırılırsa başına 0 konur. Örn. "0532418276455" → "0532 418 27 64"
 */
export function formatTrMobileInput(input: string): string {
  let d = input.replace(/\D/g, '');
  if (d.length > 2 && d.startsWith('90')) d = d.slice(2);
  if (d.startsWith('5')) d = `0${d}`;
  d = d.slice(0, 11);
  return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean).join(' ');
}

/** WhatsApp bağlantısı: wa.me uluslararası numara ister (905324182764) */
export function whatsappUrl(phone: string, text?: string): string {
  const d = phone.replace(/\D/g, '').replace(/^0/, '');
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/90${d}${query}`;
}
