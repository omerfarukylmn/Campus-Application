import type { Schemas } from '@kampus/api-types';
import type { ApiResponse, IsoDate } from '@kampus/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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

const getWeek = async (date: IsoDate | undefined, refresh: boolean) =>
  (
    await api.get<ApiResponse<MenuWeek>>('/menu/week', {
      params: refresh ? { date, refresh: true } : { date },
    })
  ).data.data;

/**
 * Haftalık menü. refresh(): çekip yenilemede bu haftaysa sunucu Üniversite Evi sitesini hemen
 * okur (günün menüsü az önce yayımlandıysa beklemeden gelir).
 */
export function useMenuWeek(date?: IsoDate) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: menuKeys.week(date),
    queryFn: () => getWeek(date, false),
  });
  const refresh = async () => {
    queryClient.setQueryData(menuKeys.week(date), await getWeek(date, true));
  };
  return { ...query, refresh };
}

export function useDish(id: string) {
  return useQuery({
    queryKey: menuKeys.dish(id),
    queryFn: async () => (await api.get<ApiResponse<Dish>>(`/menu/dishes/${id}`)).data.data,
    enabled: !!id,
  });
}
