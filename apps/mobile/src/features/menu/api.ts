import type { Schemas } from '@kampus/api-types';
import type { ApiResponse, IsoDate } from '@kampus/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';

/** Yemekhane — Sahibi: Üye 5 */
export type MenuWeek = Schemas['MenuWeekDto'];
export type MenuDay = Schemas['MenuDayDto'];
export type MenuMeal = Schemas['MenuMealDto'];
export type MenuDish = Schemas['MenuDishDto'];
export type Dish = Schemas['DishDto'];
export type MealType = Schemas['MealType'];
export type DishCategory = Schemas['DishCategory'];

export const menuKeys = {
  all: ['menu'] as const,
  /** date boşsa bu hafta */
  week: (date?: IsoDate) => [...menuKeys.all, 'week', date ?? 'current'] as const,
  dish: (id: string) => [...menuKeys.all, 'dish', id] as const,
};

export function useMenuWeek(date?: IsoDate) {
  return useQuery({
    queryKey: menuKeys.week(date),
    queryFn: async () =>
      (await api.get<ApiResponse<MenuWeek>>('/menu/week', { params: { date } })).data.data,
  });
}

export function useDish(id: string) {
  return useQuery({
    queryKey: menuKeys.dish(id),
    queryFn: async () => (await api.get<ApiResponse<Dish>>(`/menu/dishes/${id}`)).data.data,
    enabled: !!id,
  });
}
