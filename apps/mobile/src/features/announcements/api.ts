import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';

/** Duyurular — Sahibi: Üye 1 */
export type AnnouncementSummary = Schemas['AnnouncementSummaryDto'];
export type Announcement = Schemas['AnnouncementDto'];
export type AnnouncementCategory = Schemas['AnnouncementCategory'];

const PAGE_SIZE = 20;

export const announcementsKeys = {
  all: ['announcements'] as const,
  list: (category?: AnnouncementCategory) =>
    [...announcementsKeys.all, 'list', { category }] as const,
  latest: (limit: number) => [...announcementsKeys.all, 'latest', { limit }] as const,
  detail: (id: string) => [...announcementsKeys.all, 'detail', id] as const,
};

/** Duyuru listesi: aşağı kaydırdıkça sonraki sayfa gelir */
export function useAnnouncements(category?: AnnouncementCategory) {
  return useInfiniteQuery({
    queryKey: announcementsKeys.list(category),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<ApiListResponse<AnnouncementSummary>>('/announcements', {
          params: { page: pageParam, limit: PAGE_SIZE, category },
        })
      ).data,
    getNextPageParam: (last) =>
      last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.data),
  });
}

/** Anasayfadaki son duyurular */
export function useLatestAnnouncements(limit = 3) {
  return useQuery({
    queryKey: announcementsKeys.latest(limit),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<AnnouncementSummary>>('/announcements', {
          params: { limit },
        })
      ).data.data,
  });
}

export function useAnnouncement(id: string) {
  return useQuery({
    queryKey: announcementsKeys.detail(id),
    queryFn: async () =>
      (await api.get<ApiResponse<Announcement>>(`/announcements/${id}`)).data.data,
    enabled: !!id,
  });
}
