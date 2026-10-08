import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** İlanlar — Sahibi: Üye 7 */
export type ListingAdmin = Schemas['ListingAdminDto'];
export type ListingKind = Schemas['ListingKind'];
export type ListingStatus = Schemas['ListingStatus'];

export interface ListingFilters {
  page: number;
  limit: number;
  kind?: ListingKind;
  status?: ListingStatus;
  search?: string;
}

export const adminListingsKeys = {
  all: ['admin', 'listings'] as const,
  list: (filters: ListingFilters) => [...adminListingsKeys.all, 'list', filters] as const,
};

export function useAdminListings(filters: ListingFilters) {
  return useQuery({
    queryKey: adminListingsKeys.list(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<ListingAdmin>>('/admin/listings', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}

/** Kaldır / geri al Moderasyon uçlarıyla yapılır (açık şikayetler de kapanır, işlem kaydı düşer) */
function useModerateListing<T>(fn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminListingsKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'moderation'] });
    },
  });
}

export function useHideListing() {
  return useModerateListing(async ({ id, reason }: { id: string; reason: string }) =>
    api.post(`/admin/reports/LISTING/${id}/hide`, { reason }),
  );
}

export function useRestoreListing() {
  return useModerateListing(async (id: string) => api.post(`/admin/reports/LISTING/${id}/restore`));
}
