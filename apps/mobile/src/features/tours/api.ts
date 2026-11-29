import type { Schemas } from '@kampus/api-types';
import type { ApiResponse } from '@kampus/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';

/** Kampüs turları — Sahibi: Üye 4 */
export type TourSummary = Schemas['TourSummaryDto'];
export type TourDetail = Schemas['TourDto'];
export type TourStop = Schemas['TourStopDto'];

export const toursKeys = {
  all: ['tours'] as const,
  list: () => [...toursKeys.all, 'list'] as const,
  detail: (id: string) => [...toursKeys.all, 'detail', id] as const,
};

export function useTours() {
  return useQuery({
    queryKey: toursKeys.list(),
    queryFn: async () => (await api.get<ApiResponse<TourSummary[]>>('/tours')).data.data,
  });
}

export function useTour(id: string) {
  return useQuery({
    queryKey: toursKeys.detail(id),
    queryFn: async () => (await api.get<ApiResponse<TourDetail>>(`/tours/${id}`)).data.data,
    enabled: !!id,
  });
}
