import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';

/** Yurtlar — Sahibi: Üye 6 */
export type DormSummary = Schemas['DormSummaryDto'];
export type DormDetail = Schemas['DormDto'];
export type DormRoom = Schemas['DormRoomDto'];
export type DormType = Schemas['DormType'];
export type DormGender = Schemas['DormGender'];
export type DormPriceBand = Schemas['DormPriceBand'];
export type KykTariff = Schemas['KykTariffDto'];
export type DormManage = Schemas['DormManageDto'];
export type DormRevision = Schemas['DormRevisionDto'];
export type DormSnapshot = Schemas['DormEditableSnapshotDto'];
export type ManagedDorm = Schemas['ManagedDormDto'];
export type SubmitDormRevisionInput = Schemas['SubmitDormRevisionDto'];

export interface DormFilters {
  type?: DormType;
  gender?: DormGender;
  price?: DormPriceBand;
  saved?: boolean;
  order?: 'distance' | 'price';
}

type Page<T> = ApiListResponse<T>;

export const dormsKeys = {
  all: ['dorms'] as const,
  list: (filters: DormFilters) => [...dormsKeys.all, 'list', filters] as const,
  home: () => [...dormsKeys.all, 'home'] as const,
  detail: (id: string) => [...dormsKeys.all, 'detail', id] as const,
  ofPlace: (placeId: string) => [...dormsKeys.all, 'place', placeId] as const,
  managed: () => [...dormsKeys.all, 'managed'] as const,
  manage: (id: string) => [...dormsKeys.all, 'manage', id] as const,
};

const nextPage = <T>(last: Page<T>) =>
  last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined;

/** Liste (harita görünümü de aynı veriyi kullanır: yurt sayısı az, 50'şer gelir) */
export function useDorms(filters: DormFilters) {
  return useInfiniteQuery({
    queryKey: dormsKeys.list(filters),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<DormSummary>>('/dorms', {
          params: { ...filters, saved: filters.saved || undefined, page: pageParam, limit: 50 },
        })
      ).data,
    getNextPageParam: nextPage<DormSummary>,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.data),
      total: data.pages[0]?.meta.total ?? 0,
    }),
  });
}

/** Anasayfa şeridi: kampüse en yakın yurtlar */
export function useHomeDorms(limit = 6) {
  return useQuery({
    queryKey: dormsKeys.home(),
    queryFn: async () =>
      (await api.get<Page<DormSummary>>('/dorms', { params: { limit } })).data.data,
  });
}

export function useDorm(id: string) {
  return useQuery({
    queryKey: dormsKeys.detail(id),
    queryFn: async () => (await api.get<ApiResponse<DormDetail>>(`/dorms/${id}`)).data.data,
    enabled: !!id,
  });
}

/** Haritadaki yurt noktasının yurt sayfası (varsa) */
export function useDormForPlace(placeId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: dormsKeys.ofPlace(placeId ?? ''),
    queryFn: async () =>
      (await api.get<Page<DormSummary>>('/dorms', { params: { placeId, limit: 1 } })).data
        .data[0] ?? null,
    enabled: enabled && !!placeId,
    staleTime: 10 * 60_000,
  });
}

/** Kaydet / kaydı kaldır: kalp hemen dolar, hata olursa geri alınır */
export function useToggleDormSave(id: string) {
  return useMutation({
    mutationFn: async (save: boolean) =>
      save
        ? (await api.post<ApiResponse<{ saved: boolean }>>(`/dorms/${id}/save`)).data.data
        : (await api.delete<ApiResponse<{ saved: boolean }>>(`/dorms/${id}/save`)).data.data,
    onMutate: (save) => {
      const previous = queryClient.getQueryData<DormDetail>(dormsKeys.detail(id));
      if (previous) queryClient.setQueryData(dormsKeys.detail(id), { ...previous, saved: save });
      return { previous };
    },
    onError: (_error, _save, context) => {
      if (context?.previous) queryClient.setQueryData(dormsKeys.detail(id), context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [...dormsKeys.all, 'list'] });
    },
  });
}

/** Profil → Yurtlarım (yalnızca yurt yetkililiği görevi varsa istenir) */
export function useManagedDorms(enabled: boolean) {
  return useQuery({
    queryKey: dormsKeys.managed(),
    queryFn: async () => (await api.get<ApiResponse<ManagedDorm[]>>('/dorms/managed')).data.data,
    enabled,
  });
}

/** Güncelleme ekranı: şu anki bilgiler ve son talebin durumu */
export function useDormManage(id: string) {
  return useQuery({
    queryKey: dormsKeys.manage(id),
    queryFn: async () => (await api.get<ApiResponse<DormManage>>(`/dorms/${id}/manage`)).data.data,
    enabled: !!id,
  });
}

export function useSubmitDormRevision(id: string) {
  return useMutation({
    mutationFn: async (input: SubmitDormRevisionInput) =>
      (await api.post<ApiResponse<DormRevision>>(`/dorms/${id}/revisions`, input)).data.data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: dormsKeys.manage(id) });
      void queryClient.invalidateQueries({ queryKey: dormsKeys.managed() });
    },
  });
}
