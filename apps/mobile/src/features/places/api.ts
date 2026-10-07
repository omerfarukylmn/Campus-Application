import type { Schemas } from '@kampus/api-types';
import type { ApiResponse } from '@kampus/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';

/** Harita noktaları — Sahibi: Üye 4 */
export type PlaceSummary = Schemas['PlaceSummaryDto'];
export type PlaceDetail = Schemas['PlaceDto'];
export type PlaceCategory = Schemas['PlaceCategory'];

export const placesKeys = {
  all: ['places'] as const,
  list: () => [...placesKeys.all, 'list'] as const,
  detail: (id: string) => [...placesKeys.all, 'detail', id] as const,
};

/** Bütün aktif noktalar tek seferde gelir; katman süzgeci ve arama telefonda yapılır */
export function usePlaces() {
  return useQuery({
    queryKey: placesKeys.list(),
    queryFn: async () => (await api.get<ApiResponse<PlaceSummary[]>>('/places')).data.data,
    staleTime: 10 * 60_000,
  });
}

export function usePlace(id: string | undefined) {
  return useQuery({
    queryKey: placesKeys.detail(id ?? ''),
    queryFn: async () => (await api.get<ApiResponse<PlaceDetail>>(`/places/${id}`)).data.data,
    enabled: !!id,
  });
}
