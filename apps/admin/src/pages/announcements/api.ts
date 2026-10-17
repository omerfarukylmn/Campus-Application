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

/** Tablodan tek dokunuşla sabitle / sabitlemeyi kaldır */
export function usePinAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isPinned }: { id: string; isPinned: boolean }) =>
      (await api.patch<ApiResponse<Announcement>>(`/admin/announcements/${id}`, { isPinned })).data
        .data,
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

// ------------------------------------------------------------------ okunan web siteleri

export type AnnouncementFeed = Schemas['AnnouncementFeedAdminDto'];
const feedsKey = [...adminAnnouncementsKeys.all, 'feeds'] as const;

/** Duyuruları okunan siteler: ana site + öğrencilerin açtığı bölüm siteleri */
export function useAnnouncementFeeds() {
  return useQuery({
    queryKey: feedsKey,
    queryFn: async () =>
      (await api.get<ApiResponse<AnnouncementFeed[]>>('/admin/announcement-feeds')).data.data,
  });
}

/** "Şimdi oku" */
export function useSyncAnnouncementFeed() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (key: string) =>
      (
        await api.post<ApiResponse<AnnouncementFeed>>(
          `/admin/announcement-feeds/${encodeURIComponent(key)}/sync`,
        )
      ).data.data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: feedsKey }),
  });
}
