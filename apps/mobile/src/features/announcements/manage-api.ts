import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { useInfiniteQuery, useMutation } from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';
import { announcementsKeys } from './api';

/**
 * Duyuru yazma ve yönetme — Sahibi: Üye 1
 * admin: yönetici herkese duyuru yazar, sabitler (/admin/announcements).
 * staff: personel kendi bölümünün öğrencilerine yazar; yalnızca kendi duyurularını görür ve
 * düzenler (/announcements/mine, /announcements). Birim ve bölüm API'de profilden gelir.
 */
export type ManageMode = 'admin' | 'staff';
export type ManagedAnnouncement = Schemas['AnnouncementAdminDto'];
export type AnnouncementInput = Schemas['CreateAnnouncementDto'];
export type StaffAnnouncementInput = Schemas['CreateStaffAnnouncementDto'];

const PATHS: Record<ManageMode, { list: string; item: string }> = {
  admin: { list: '/admin/announcements', item: '/admin/announcements' },
  staff: { list: '/announcements/mine', item: '/announcements' },
};
const LIMIT = 20;

export const manageKeys = {
  list: (mode: ManageMode) => [...announcementsKeys.all, 'manage', mode] as const,
};

export function useManagedAnnouncements(mode: ManageMode) {
  return useInfiniteQuery({
    queryKey: manageKeys.list(mode),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<ApiListResponse<ManagedAnnouncement>>(PATHS[mode].list, {
          params: { page: pageParam, limit: LIMIT },
        })
      ).data,
    getNextPageParam: (last) =>
      last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.data),
  });
}

/** Düzenleme ekranı: listedeki kayıt önbellekten okunur */
export function useManagedAnnouncement(mode: ManageMode, id: string | undefined) {
  const list = useManagedAnnouncements(mode);
  return { ...list, data: list.data?.find((a) => a.id === id) };
}

/** Yönetim listeleri, anasayfa, Bölümüm ve Üniversite sekmeleri aynı anahtarın altında */
const afterChange = () => void queryClient.invalidateQueries({ queryKey: announcementsKeys.all });

export function useSaveManagedAnnouncement(mode: ManageMode) {
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: Partial<AnnouncementInput> | Partial<StaffAnnouncementInput>;
    }) => {
      const path = PATHS[mode].item;
      return id
        ? (await api.patch<ApiResponse<ManagedAnnouncement>>(`${path}/${id}`, input)).data.data
        : (await api.post<ApiResponse<ManagedAnnouncement>>(path, input)).data.data;
    },
    onSuccess: afterChange,
  });
}

export function useDeleteManagedAnnouncement(mode: ManageMode) {
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`${PATHS[mode].item}/${id}`);
    },
    onSuccess: afterChange,
  });
}
