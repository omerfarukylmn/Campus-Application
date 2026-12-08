import type { Schemas } from '@kampus/api-types';
import type { ApiResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Akademik takvim — Sahibi: Üye 1 */
export type AcademicCalendar = Schemas['AcademicCalendarDto'];
export type AcademicEvent = Schemas['AcademicEventDto'];
export type AcademicEventInput = Schemas['CreateAcademicEventDto'];

export const adminCalendarKeys = {
  all: ['admin', 'academic-calendar'] as const,
  detail: (year?: string) => [...adminCalendarKeys.all, 'detail', year ?? 'current'] as const,
};

export function useAdminCalendar(year?: string) {
  return useQuery({
    queryKey: adminCalendarKeys.detail(year),
    queryFn: async () =>
      (
        await api.get<ApiResponse<AcademicCalendar>>('/admin/academic-calendar', {
          params: { year },
        })
      ).data.data,
    placeholderData: keepPreviousData,
  });
}

export function useSaveAcademicEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: AcademicEventInput }) => {
      const response = id
        ? await api.patch<ApiResponse<AcademicEvent>>(`/admin/academic-calendar/${id}`, input)
        : await api.post<ApiResponse<AcademicEvent>>('/admin/academic-calendar', input);
      return response.data.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCalendarKeys.all }),
  });
}

export function useDeleteAcademicEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/academic-calendar/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCalendarKeys.all }),
  });
}
