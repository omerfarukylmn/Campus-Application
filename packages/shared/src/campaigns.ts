/**
 * İşletme ve kampanya kuralları. Sahibi: Üye 5
 * İşletme türlerinin değerleri campaigns.prisma → BusinessCategory ile birebir aynıdır.
 */
export const BUSINESS_CATEGORIES = [
  'FOOD',
  'STATIONERY',
  'SPORTS',
  'ENTERTAINMENT',
  'SERVICES',
  'OTHER',
] as const;
export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

export const CAMPAIGN_RULES = {
  TITLE_MIN: 5,
  TITLE_MAX: 80,
  /** Rozetteki kısa indirim: "%20", "2 bilet", "45 TL" */
  DISCOUNT_MAX: 12,
  DESCRIPTION_MAX: 1000,
  CONDITIONS_MAX: 6,
  CONDITION_MAX: 120,
  /** İndirim kodu: büyük harf, rakam ve tire */
  CODE_PATTERN: '^[A-Z0-9-]{4,16}$',
  /** Bir kampanya en fazla bu kadar gün sürer */
  MAX_DAYS: 180,
  /** Bitişine bu kadar gün kalan kampanya "Son n gün" olarak işaretlenir */
  ENDING_SOON_DAYS: 3,
  BUSINESS_NAME_MAX: 60,
  BUSINESS_DESCRIPTION_MAX: 500,
} as const;
