import type { DishCategory } from './api';

/** Yemekhane etiketleri — Sahibi: Üye 5 */
export const DISH_CATEGORY_LABELS: Record<DishCategory, string> = {
  SOUP: 'Çorba',
  MAIN: 'Ana yemek',
  SIDE: 'Yardımcı yemek',
  SALAD: 'Salata',
  DESSERT: 'Tatlı',
  DRINK: 'İçecek',
};

export const DISH_CATEGORY_COLORS: Record<DishCategory, string> = {
  SOUP: 'orange',
  MAIN: 'red',
  SIDE: 'gold',
  SALAD: 'green',
  DESSERT: 'magenta',
  DRINK: 'blue',
};

/** weekday: 1 = Pazartesi … 7 = Pazar */
export const WEEKDAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

/** "2026-11-23" → "23 Kasım" */
export function formatDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1)).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

/** Takvim gününe gün ekler ("2026-11-23" + 7 → "2026-11-30") */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, (d ?? 1) + days)).toISOString().slice(0, 10);
}

/** "45,00" gibi TL yazısı ↔ kuruş */
export const kurusToTl = (kurus: number) => kurus / 100;
export const tlToKurus = (tl: number) => Math.round(tl * 100);
