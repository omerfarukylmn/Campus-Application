import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';
import { communitiesKeys } from '@/features/communities/api';

/** Etkinlikler — Sahibi: Üye 3 */
export type EventSummary = Schemas['EventSummaryDto'];
export type EventDetail = Schemas['EventDto'];
export type ManagedEvent = Schemas['ManagedEventDto'];
export type EventCategory = Schemas['EventCategory'];
export type ApprovalStatus = Schemas['ApprovalStatus'];
export type Attendee = Schemas['AttendeeDto'];
export type CreateEventInput = Schemas['CreateEventDto'];
export type UpdateEventInput = Schemas['UpdateEventDto'];
type Attendance = Schemas['AttendanceDto'];

export type EventRange = 'today' | 'week' | 'weekend' | 'month';
export type EventScope = 'upcoming' | 'past';

export interface EventFilters {
  category?: EventCategory;
  range?: EventRange;
  communityId?: string;
  scope?: EventScope;
}

export const eventsKeys = {
  all: ['events'] as const,
  list: (filters: EventFilters) => [...eventsKeys.all, 'list', filters] as const,
  joined: (scope: EventScope) => [...eventsKeys.all, 'joined', scope] as const,
  managed: (communityId: string) => [...eventsKeys.all, 'managed', communityId] as const,
  detail: (id: string) => [...eventsKeys.all, 'detail', id] as const,
  attendees: (id: string, search: string) => [...eventsKeys.all, 'attendees', id, search] as const,
};

type Page<T> = ApiListResponse<T>;
const nextPage = <T>(last: Page<T>) =>
  last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined;

function useEventPages<T>(key: readonly unknown[], url: string, params: object, enabled = true) {
  return useInfiniteQuery({
    queryKey: key,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (await api.get<Page<T>>(url, { params: { ...params, page: pageParam, limit: 20 } })).data,
    getNextPageParam: nextPage<T>,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.data),
      total: data.pages[0]?.meta.total ?? 0,
    }),
    enabled,
  });
}

export function useEvents(filters: EventFilters) {
  return useEventPages<EventSummary>(eventsKeys.list(filters), '/events', filters);
}

export function useJoinedEvents(scope: EventScope, enabled: boolean) {
  return useEventPages<EventSummary>(
    eventsKeys.joined(scope),
    '/events/joined',
    { scope },
    enabled,
  );
}

export function useManagedEvents(communityId: string) {
  return useEventPages<ManagedEvent>(eventsKeys.managed(communityId), '/events/managed', {
    communityId,
  });
}

export function useAttendees(id: string, search: string) {
  return useEventPages<Attendee>(eventsKeys.attendees(id, search), `/events/${id}/attendees`, {
    search: search || undefined,
  });
}

/** Anasayfadaki yaklaşan etkinlikler şeridi */
export function useUpcomingEvents(limit = 5) {
  return useQuery({
    queryKey: [...eventsKeys.all, 'upcoming', limit],
    queryFn: async () =>
      (await api.get<Page<EventSummary>>('/events', { params: { limit } })).data.data,
  });
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: eventsKeys.detail(id),
    queryFn: async () => (await api.get<ApiResponse<EventDetail>>(`/events/${id}`)).data.data,
    enabled: !!id,
  });
}

/** Katıl / geri al: detay hemen güncellenir, listeler arkada tazelenir */
export function useAttendance(id: string) {
  return useMutation({
    mutationFn: async (attend: boolean) =>
      attend
        ? (await api.post<ApiResponse<Attendance>>(`/events/${id}/attend`)).data.data
        : (await api.delete<ApiResponse<Attendance>>(`/events/${id}/attend`)).data.data,
    onSuccess: (state) => {
      queryClient.setQueryData<EventDetail>(eventsKeys.detail(id), (old) =>
        old ? { ...old, ...state } : old,
      );
      void queryClient.invalidateQueries({ queryKey: [...eventsKeys.all, 'list'] });
      void queryClient.invalidateQueries({ queryKey: [...eventsKeys.all, 'joined'] });
      void queryClient.invalidateQueries({ queryKey: [...eventsKeys.all, 'upcoming'] });
    },
  });
}

/** Yönetici işlerinden sonra bütün etkinlik ve topluluk önbelleği tazelenir */
function refreshAfterManage(event?: EventDetail) {
  if (event) queryClient.setQueryData(eventsKeys.detail(event.id), event);
  void queryClient.invalidateQueries({ queryKey: eventsKeys.all });
  void queryClient.invalidateQueries({ queryKey: communitiesKeys.all });
}

export function useSaveEvent() {
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: CreateEventInput | UpdateEventInput;
    }) =>
      id
        ? (await api.patch<ApiResponse<EventDetail>>(`/events/${id}`, input)).data.data
        : (await api.post<ApiResponse<EventDetail>>('/events', input)).data.data,
    onSuccess: refreshAfterManage,
  });
}

export function useCancelEvent(id: string) {
  return useMutation({
    mutationFn: async (reason: string) =>
      (await api.post<ApiResponse<EventDetail>>(`/events/${id}/cancel`, { reason })).data.data,
    onSuccess: refreshAfterManage,
  });
}

export function useDeleteEvent(id: string) {
  return useMutation({
    mutationFn: async () => {
      await api.delete(`/events/${id}`);
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: eventsKeys.detail(id) });
      refreshAfterManage();
    },
  });
}

export function useCheckIn(id: string) {
  return useMutation({
    mutationFn: async ({ userId, checkedIn }: { userId: string; checkedIn: boolean }) =>
      (
        await api.put<ApiResponse<Attendee>>(`/events/${id}/attendees/${userId}/check-in`, {
          checkedIn,
        })
      ).data.data,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [...eventsKeys.all, 'attendees', id] }),
  });
}
