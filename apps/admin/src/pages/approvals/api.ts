import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Onay kuyruğu — Sahibi: Üye 3 */
export type EventAdmin = Schemas['EventAdminDto'];
export type ApprovalStatus = Schemas['ApprovalStatus'];
export type EventCategory = Schemas['EventCategory'];

export interface EventFilters {
  page: number;
  limit: number;
  status?: ApprovalStatus;
  search?: string;
}

export const adminEventsKeys = {
  all: ['admin', 'events'] as const,
  list: (filters: EventFilters) => [...adminEventsKeys.all, 'list', filters] as const,
  pendingCount: () => [...adminEventsKeys.all, 'pending-count'] as const,
};

export function useAdminEvents(filters: EventFilters) {
  return useQuery({
    queryKey: adminEventsKeys.list(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<EventAdmin>>('/admin/events', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}

/** Sekmedeki "bekleyen" sayısı */
export function usePendingEventCount() {
  return useQuery({
    queryKey: adminEventsKeys.pendingCount(),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<EventAdmin>>('/admin/events', {
          params: { status: 'PENDING', limit: 1 },
        })
      ).data.meta.total,
  });
}

function useReview<T>(fn: (input: T) => Promise<EventAdmin>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminEventsKeys.all }),
  });
}

export function useApproveEvent() {
  return useReview(
    async (id: string) =>
      (await api.post<ApiResponse<EventAdmin>>(`/admin/events/${id}/approve`)).data.data,
  );
}

export function useRejectEvent() {
  return useReview(
    async ({ id, reason }: { id: string; reason: string }) =>
      (await api.post<ApiResponse<EventAdmin>>(`/admin/events/${id}/reject`, { reason })).data.data,
  );
}
