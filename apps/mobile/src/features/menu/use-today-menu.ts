import { formatPriceKurus } from '@kampus/shared';
import { useState } from 'react';
import { type MenuMeal, useMenuWeek } from './api';
import { useStaffPrice } from './use-staff-price';
import { endMinutes, istanbulMinutesNow } from './format';

export interface TodayMenu {
  state: 'meal' | 'closed' | 'notPublished' | 'done' | 'loading';
  meal?: MenuMeal;
  /** Öğünün ana yemeği (yoksa ilk yemek) */
  dish?: string;
  price?: string;
}

/**
 * Anasayfadaki "bugünün menüsü" kutusu: öğle bitene kadar öğle, sonra akşam yemeği;
 * akşam da bittiyse "bugünlük bitti". Yemekhane ekranıyla aynı önbelleği kullanır.
 */
export function useTodayMenu(): TodayMenu {
  const week = useMenuWeek();
  const staff = useStaffPrice();
  // Ekran açıldığı an; her çizimde saat okunmasın (React Compiler saflık kuralı)
  const [minutes] = useState(() => istanbulMinutesNow());
  if (!week.data) return { state: 'loading' };
  const today = week.data.days.find((d) => d.isToday);
  if (!today || today.status === 'CLOSED') return { state: 'closed' };
  if (today.status === 'NOT_PUBLISHED') return { state: 'notPublished' };
  const meal = today.meals.find((m) => minutes <= endMinutes(m.hours));
  if (!meal) return { state: 'done' };
  const main = meal.items.find((d) => d.category === 'MAIN') ?? meal.items[0];
  return {
    state: 'meal',
    meal,
    dish: main?.name,
    price: formatPriceKurus(staff ? week.data.staffPriceKurus : week.data.studentPriceKurus),
  };
}
