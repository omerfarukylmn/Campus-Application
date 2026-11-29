import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Kampüs turları — Sahibi: Üye 4 */
export type TourAdmin = Schemas['TourAdminDto'];
export type TourInput = Schemas['CreateTourDto'];

export const adminToursKeys = {
  all: ['admin', 'tours'] as const,
  list: (page: number, search?: string) =>
    [...adminToursKeys.all, 'list', { page, search }] as const,
};

export function useAdminTours(page: number, limit: number, search?: string) {
  return useQuery({
    queryKey: adminToursKeys.list(page, search),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<TourAdmin>>('/admin/tours', {
          params: { page, limit, search },
        })
      ).data,
    placeholderData: keepPreviousData,
  });
}

function useTourMutation<T, R>(fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminToursKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'places'] });
    },
  });
}

export function useSaveTour() {
  return useTourMutation(async ({ id, input }: { id?: string; input: TourInput }) => {
    const response = id
      ? await api.patch<ApiResponse<TourAdmin>>(`/admin/tours/${id}`, input)
      : await api.post<ApiResponse<TourAdmin>>('/admin/tours', input);
    return response.data.data;
  });
}

export function useDeleteTour() {
  return useTourMutation(async (id: string) => {
    await api.delete(`/admin/tours/${id}`);
  });
}
