/**
 * Yurt kuralları — Sahibi: Üye 6
 * Değerler apps/api/prisma/schema/dorms.prisma → DormType, DormGender ile birebir aynıdır.
 * Ekrandaki adlar mobilde dorms.types.<DEĞER>, dorms.genders.<DEĞER>, dorms.amenities.<DEĞER>.
 */

/** KYK: devlet yurdu (Gençlik ve Spor Bakanlığı) · PRIVATE: özel ya da vakıf yurdu */
export const DORM_TYPES = ['KYK', 'PRIVATE'] as const;
export type DormType = (typeof DORM_TYPES)[number];

export const DORM_GENDERS = ['FEMALE', 'MALE'] as const;
export type DormGender = (typeof DORM_GENDERS)[number];

/** Yurdun sunduğu imkânlar (detaydaki simge ızgarası ve süzgeç) */
export const DORM_AMENITIES = [
  'WIFI',
  'MEALS',
  'SECURITY',
  'STUDY_ROOM',
  'LAUNDRY',
  'PRIVATE_BATH',
  'SHUTTLE',
  'CAFETERIA',
  'GYM',
  'HEATING',
] as const;
export type DormAmenity = (typeof DORM_AMENITIES)[number];
export const isDormAmenity = (value: string): value is DormAmenity =>
  (DORM_AMENITIES as readonly string[]).includes(value);

/** KYK yurtlarının ücret tipleri (Tip 1 … Tip 6) */
export const KYK_TIERS = [1, 2, 3, 4, 5, 6] as const;
export type KykTier = (typeof KYK_TIERS)[number];

export const DORM_RULES = {
  NAME_MIN: 3,
  NAME_MAX: 100,
  DESCRIPTION_MAX: 1500,
  ADDRESS_MAX: 200,
  ROOMS_MAX: 12,
  ROOM_NAME_MAX: 60,
  ROOM_DESCRIPTION_MAX: 160,
  /** Aylık en fazla 200.000 TL (kuruş) — yazım hatasını yakalamak için */
  PRICE_MAX_KURUS: 20_000_000,
  PRICE_NOTE_MAX: 200,
  PHOTOS_MAX: 8,
  REJECT_REASON_MIN: 5,
  REJECT_REASON_MAX: 300,
} as const;

/** Liste süzgecindeki aylık fiyat aralıkları (kuruş); [alt, üst) */
export const DORM_PRICE_BANDS = [
  { key: 'UNDER_2000', min: 0, max: 200_000 },
  { key: 'FROM_2000_TO_10000', min: 200_000, max: 1_000_000 },
  { key: 'OVER_10000', min: 1_000_000, max: Number.MAX_SAFE_INTEGER },
] as const;
export type DormPriceBand = (typeof DORM_PRICE_BANDS)[number]['key'];

export interface PriceRange {
  minKurus: number;
  maxKurus: number;
}

/** Fiyatların en düşüğü ve en yükseği; hiç fiyat yoksa null ("Fiyat için arayın") */
export function priceRangeOf(prices: readonly (number | null | undefined)[]): PriceRange | null {
  const known = prices.filter((p): p is number => typeof p === 'number' && p > 0);
  if (known.length === 0) return null;
  return { minKurus: Math.min(...known), maxKurus: Math.max(...known) };
}

/** Fiyat aralığı süzgeç bandıyla kesişiyor mu? */
export function overlapsBand(range: PriceRange | null, band: DormPriceBand): boolean {
  if (!range) return false;
  const b = DORM_PRICE_BANDS.find((x) => x.key === band);
  if (!b) return true;
  return range.maxKurus >= b.min && range.minKurus < b.max;
}
