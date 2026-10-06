/**
 * Yemekhane kuralları. Sahibi: Üye 5
 * Öğün ve yemek türlerinin değerleri menu.prisma → MealType, DishCategory ile birebir aynıdır.
 */
export const MEAL_TYPES = ['LUNCH', 'DINNER'] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const DISH_CATEGORIES = ['SOUP', 'MAIN', 'SIDE', 'SALAD', 'DESSERT', 'DRINK'] as const;
export type DishCategory = (typeof DISH_CATEGORIES)[number];

export const MENU_RULES = {
  DISHES_PER_MEAL_MAX: 6,
  DISH_NAME_MIN: 2,
  DISH_NAME_MAX: 60,
  CALORIES_MAX: 3000,
  CLOSED_REASON_MAX: 120,
  /** "Bugün öğlen" bildiriminin gönderildiği İstanbul saati */
  NOTIFY_AT: '10:30',
} as const;

/** "2026-11-23" biçimindeki takvim günü (İstanbul) */
export type IsoDate = string;
export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
