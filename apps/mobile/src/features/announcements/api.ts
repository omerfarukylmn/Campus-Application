import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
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

// ------------------------------------------------------------------ bölüm ve üniversite siteleri

export type WebAnnouncement = Schemas['WebAnnouncementDto'];
export type WebAnnouncementDetail = Schemas['WebAnnouncementDetailDto'];
export type DepartmentFeed = Schemas['DepartmentFeedDto'];
export type UniversityFeedItem = Schemas['UniversityFeedItemDto'];
/** Üniversite sekmesi süzgeci: firat.edu.tr (WEB) ya da panel duyurusu kategorisi */
export type UniversityFilter = { source?: 'WEB'; category?: AnnouncementCategory };

export const feedKeys = {
  department: [...announcementsKeys.all, 'department'] as const,
  university: (filter: UniversityFilter) =>
    [...announcementsKeys.all, 'university', filter] as const,
  web: (id: string) => [...announcementsKeys.all, 'web', id] as const,
};

const getDepartmentFeed = async (refresh: boolean) =>
  (
    await api.get<ApiResponse<DepartmentFeed>>('/announcement-feeds/department', {
      params: refresh ? { refresh: true } : undefined,
    })
  ).data.data;

/**
 * "Bölümüm": profildeki bölümün web sitesindeki duyurular (giriş gerekir).
 * refresh(): çekip yenilemede siteyi hemen okutur (sunucu dakikada bir okur).
 */
export function useDepartmentFeed(enabled = true) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: feedKeys.department,
    queryFn: () => getDepartmentFeed(false),
    enabled,
  });
  const refresh = async () => {
    queryClient.setQueryData(feedKeys.department, await getDepartmentFeed(true));
  };
  return { ...query, refresh };
}

/** "Üniversite": panel duyuruları + www.firat.edu.tr, tarih sırasıyla; aşağı kaydırdıkça sonraki sayfa */
export function useUniversityFeed(filter: UniversityFilter) {
  return useInfiniteQuery({
    queryKey: feedKeys.university(filter),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<ApiListResponse<UniversityFeedItem>>('/announcement-feeds/university', {
          params: { page: pageParam, limit: PAGE_SIZE, ...filter },
        })
      ).data,
    getNextPageParam: (last) =>
      last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.data),
  });
}

/** Çekip yenilemede firat.edu.tr'yi hemen okutur; ardından liste yenilenir */
export const refreshUniversitySite = () =>
  api.get('/announcement-feeds/university', { params: { refresh: true, source: 'WEB', limit: 1 } });

/** Siteden okunan duyurunun ayrıntısı (metin ilk açılışta siteden okunur) */
export function useWebAnnouncement(id: string) {
  return useQuery({
    queryKey: feedKeys.web(id),
    queryFn: async () =>
      (await api.get<ApiResponse<WebAnnouncementDetail>>(`/announcement-feeds/items/${id}`)).data
        .data,
    enabled: !!id,
  });
}
