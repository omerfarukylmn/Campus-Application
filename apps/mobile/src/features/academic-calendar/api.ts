import type { Schemas } from '@kampus/api-types';
import type { ApiResponse } from '@kampus/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/core/api/client';

/** Akademik takvim — Sahibi: Üye 1 */
export type AcademicCalendar = Schemas['AcademicCalendarDto'];
export type AcademicEvent = Schemas['AcademicEventDto'];
export type AcademicEventInput = Schemas['CreateAcademicEventDto'];

export const academicCalendarKeys = {
  all: ['academic-calendar'] as const,
  detail: (year?: string) => [...academicCalendarKeys.all, 'detail', year ?? 'current'] as const,
  admin: (year?: string) => [...academicCalendarKeys.all, 'admin', year ?? 'current'] as const,
};

/** Herkese açık takvim; yıl verilmezse bugünün akademik yılı */
export function useAcademicCalendar(year?: string) {
  return useQuery({
    queryKey: academicCalendarKeys.detail(year),
    queryFn: async () =>
      (await api.get<ApiResponse<AcademicCalendar>>('/academic-calendar', { params: { year } }))
        .data.data,
    // Takvim nadiren değişir; ekranlar arasında gezerken yeniden istemesin
    staleTime: 30 * 60 * 1000,
  });
}

/** Yönetici: ekle, düzenle (id verilirse), sil */
export function useSaveAcademicEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: AcademicEventInput }) =>
      id
        ? (await api.patch<ApiResponse<AcademicEvent>>(`/admin/academic-calendar/${id}`, input))
            .data.data
        : (await api.post<ApiResponse<AcademicEvent>>('/admin/academic-calendar', input)).data.data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: academicCalendarKeys.all }),
  });
}

export function useDeleteAcademicEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/academic-calendar/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: academicCalendarKeys.all }),
  });
}
