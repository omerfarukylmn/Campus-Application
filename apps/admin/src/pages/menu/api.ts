import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse, IsoDate } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Yemekhane menüsü — Sahibi: Üye 5 */
export type MenuWeek = Schemas['MenuWeekDto'];
export type MenuDay = Schemas['MenuDayDto'];
export type DishAdmin = Schemas['DishAdminDto'];
export type DishInput = Schemas['CreateDishDto'];
export type DishCategory = Schemas['DishCategory'];
export type SaveDayInput = Schemas['SaveMenuDayDto'];
export type ImportResult = Schemas['ImportResultDto'];
export type MenuSettings = Schemas['MenuSettingsDto'];
export type MenuSyncResult = Schemas['MenuSyncResultDto'];

export interface DishFilters {
  page: number;
  limit: number;
  search?: string;
  category?: DishCategory;
}

export const adminMenuKeys = {
  all: ['admin', 'menu'] as const,
  week: (date: IsoDate) => [...adminMenuKeys.all, 'week', date] as const,
  dishes: (filters: DishFilters) => [...adminMenuKeys.all, 'dishes', filters] as const,
  settings: () => [...adminMenuKeys.all, 'settings'] as const,
};

export function useAdminMenuWeek(date: IsoDate) {
  return useQuery({
    queryKey: adminMenuKeys.week(date),
    queryFn: async () =>
      (await api.get<ApiResponse<MenuWeek>>('/admin/menu/week', { params: { date } })).data.data,
    placeholderData: keepPreviousData,
  });
}

export function useDishes(filters: DishFilters, enabled = true) {
  return useQuery({
    queryKey: adminMenuKeys.dishes(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<DishAdmin>>('/admin/menu/dishes', { params: filters })).data,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useMenuSettings() {
  return useQuery({
    queryKey: adminMenuKeys.settings(),
    queryFn: async () =>
      (await api.get<ApiResponse<MenuSettings>>('/admin/menu/settings')).data.data,
  });
}

/** Her değişiklikten sonra panelin menü önbelleği tazelenir */
function useMenuMutation<T, R>(fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminMenuKeys.all }),
  });
}

export function useSaveMenuDay() {
  return useMenuMutation(
    async ({ date, input }: { date: IsoDate; input: SaveDayInput }) =>
      (await api.put<ApiResponse<MenuDay>>(`/admin/menu/days/${date}`, input)).data.data,
  );
}

export function useCopyWeek() {
  return useMenuMutation(
    async (input: { from: IsoDate; to: IsoDate }) =>
      (await api.post<ApiResponse<MenuWeek>>('/admin/menu/copy-week', input)).data.data,
  );
}

export function useImportMenu() {
  return useMenuMutation(
    async (csv: string) =>
      (await api.post<ApiResponse<ImportResult>>('/admin/menu/import', { csv })).data.data,
  );
}

/** Üniversite Evi'nden günün menüsünü hemen çek (sunucu bunu saatte bir kendiliğinden yapar) */
export function useSyncUnievi() {
  return useMenuMutation(
    async () => (await api.post<ApiResponse<MenuSyncResult>>('/admin/menu/sync')).data.data,
  );
}

export function useSaveDish() {
  return useMenuMutation(async ({ id, input }: { id?: string; input: DishInput }) => {
    const response = id
      ? await api.patch<ApiResponse<DishAdmin>>(`/admin/menu/dishes/${id}`, input)
      : await api.post<ApiResponse<DishAdmin>>('/admin/menu/dishes', input);
    return response.data.data;
  });
}

export function useDeleteDish() {
  return useMenuMutation(async (id: string) => {
    await api.delete(`/admin/menu/dishes/${id}`);
  });
}

export function useSaveMenuSettings() {
  return useMenuMutation(
    async (input: MenuSettings) =>
      (await api.put<ApiResponse<MenuSettings>>('/admin/menu/settings', input)).data.data,
  );
}
