import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Duyurular — Sahibi: Üye 1 */
export type Announcement = Schemas['AnnouncementAdminDto'];
export type AnnouncementInput = Schemas['CreateAnnouncementDto'];
export type AnnouncementCategory = Schemas['AnnouncementCategory'];
export type AnnouncementStatus = Schemas['AnnouncementStatus'];

export interface AnnouncementFilters {
  page: number;
  limit: number;
  search?: string;
  category?: AnnouncementCategory;
  status?: AnnouncementStatus;
}

export const adminAnnouncementsKeys = {
  all: ['admin', 'announcements'] as const,
  list: (filters: AnnouncementFilters) => [...adminAnnouncementsKeys.all, 'list', filters] as const,
};

export function useAdminAnnouncements(filters: AnnouncementFilters) {
  return useQuery({
    queryKey: adminAnnouncementsKeys.list(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<Announcement>>('/admin/announcements', { params: filters }))
        .data,
    placeholderData: keepPreviousData,
  });
}

export function useSaveAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: AnnouncementInput }) => {
      const response = id
        ? await api.patch<ApiResponse<Announcement>>(`/admin/announcements/${id}`, input)
        : await api.post<ApiResponse<Announcement>>('/admin/announcements', input);
      return response.data.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminAnnouncementsKeys.all }),
  });
}

export function useDeleteAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/announcements/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminAnnouncementsKeys.all }),
  });
}
