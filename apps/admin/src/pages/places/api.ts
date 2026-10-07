import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Harita noktaları — Sahibi: Üye 4 */
export type PlaceAdmin = Schemas['PlaceAdminDto'];
export type PlaceInput = Schemas['CreatePlaceDto'];
export type PlaceCategory = Schemas['PlaceCategory'];
export type PlaceSummary = Schemas['PlaceSummaryDto'];

export interface PlaceFilters {
  page: number;
  limit: number;
  search?: string;
  category?: PlaceCategory;
  active?: boolean;
}

export const adminPlacesKeys = {
  all: ['admin', 'places'] as const,
  list: (filters: PlaceFilters) => [...adminPlacesKeys.all, 'list', filters] as const,
  options: () => [...adminPlacesKeys.all, 'options'] as const,
};

export function useAdminPlaces(filters: PlaceFilters) {
  return useQuery({
    queryKey: adminPlacesKeys.list(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<PlaceAdmin>>('/admin/places', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}

/** Tur durağı seçerken: uygulamadaki bütün aktif noktalar */
export function usePlaceOptions() {
  return useQuery({
    queryKey: adminPlacesKeys.options(),
    queryFn: async () => (await api.get<ApiResponse<PlaceSummary[]>>('/places')).data.data,
  });
}

function usePlaceMutation<T, R>(fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminPlacesKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'tours'] });
    },
  });
}

export function useSavePlace() {
  return usePlaceMutation(async ({ id, input }: { id?: string; input: PlaceInput }) => {
    const response = id
      ? await api.patch<ApiResponse<PlaceAdmin>>(`/admin/places/${id}`, input)
      : await api.post<ApiResponse<PlaceAdmin>>('/admin/places', input);
    return response.data.data;
  });
}

export function useDeletePlace() {
  return usePlaceMutation(async (id: string) => {
    await api.delete(`/admin/places/${id}`);
  });
}
