import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';

/** İlanlar — Sahibi: Üye 7 */
export type ListingSummary = Schemas['ListingSummaryDto'];
export type ListingDetail = Schemas['ListingDto'];
export type MyListing = Schemas['MyListingDto'];
export type ListingKind = Schemas['ListingKind'];
export type ListingStatus = Schemas['ListingStatus'];
export type CreateListingInput = Schemas['CreateListingDto'];
export type UpdateListingInput = Schemas['UpdateListingDto'];
export type MyListingsState = 'active' | 'closed';

export interface ListingFilters {
  kind?: ListingKind;
  search?: string;
  saved?: boolean;
}

type Page<T> = ApiListResponse<T>;

export const listingsKeys = {
  all: ['listings'] as const,
  list: (filters: ListingFilters) => [...listingsKeys.all, 'list', filters] as const,
  detail: (id: string) => [...listingsKeys.all, 'detail', id] as const,
  mine: (state: MyListingsState) => [...listingsKeys.all, 'mine', state] as const,
};

const nextPage = <T>(last: Page<T>) =>
  last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined;

export function useListings(filters: ListingFilters) {
  return useInfiniteQuery({
    queryKey: listingsKeys.list(filters),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<ListingSummary>>('/listings', {
          params: {
            kind: filters.kind,
            search: filters.search || undefined,
            saved: filters.saved || undefined,
            page: pageParam,
            limit: 20,
          },
        })
      ).data,
    getNextPageParam: nextPage<ListingSummary>,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.data),
      total: data.pages[0]?.meta.total ?? 0,
    }),
  });
}

export function useListing(id: string) {
  return useQuery({
    queryKey: listingsKeys.detail(id),
    queryFn: async () => (await api.get<ApiResponse<ListingDetail>>(`/listings/${id}`)).data.data,
    enabled: !!id,
  });
}

/** İlanlarım (enabled: giriş yapıldıysa) */
export function useMyListings(state: MyListingsState, enabled = true) {
  return useInfiniteQuery({
    queryKey: listingsKeys.mine(state),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<MyListing>>('/listings/mine', {
          params: { state, page: pageParam, limit: 20 },
        })
      ).data,
    getNextPageParam: nextPage<MyListing>,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.data),
      total: data.pages[0]?.meta.total ?? 0,
    }),
    enabled,
  });
}

/** Sahibin işlerinden sonra bütün ilan önbelleği tazelenir */
function refresh(detail?: ListingDetail) {
  if (detail) queryClient.setQueryData(listingsKeys.detail(detail.id), detail);
  void queryClient.invalidateQueries({ queryKey: listingsKeys.all });
}

export function useSaveListing() {
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: CreateListingInput | UpdateListingInput;
    }) =>
      id
        ? (await api.patch<ApiResponse<ListingDetail>>(`/listings/${id}`, input)).data.data
        : (await api.post<ApiResponse<ListingDetail>>('/listings', input)).data.data,
    onSuccess: refresh,
  });
}

function useOwnerAction(action: 'close' | 'republish') {
  return useMutation({
    mutationFn: async (id: string) =>
      (await api.post<ApiResponse<MyListing>>(`/listings/${id}/${action}`)).data.data,
    onSuccess: () => refresh(),
  });
}

export const useCloseListing = () => useOwnerAction('close');
export const useRepublishListing = () => useOwnerAction('republish');

export function useDeleteListing() {
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/listings/${id}`);
    },
    onSuccess: () => refresh(),
  });
}

/** Kaydet / kaydı kaldır: kalp hemen dolar, hata olursa geri alınır */
export function useToggleListingSave(id: string) {
  return useMutation({
    mutationFn: async (save: boolean) =>
      save
        ? (await api.post<ApiResponse<{ saved: boolean }>>(`/listings/${id}/save`)).data.data
        : (await api.delete<ApiResponse<{ saved: boolean }>>(`/listings/${id}/save`)).data.data,
    onMutate: (save) => {
      const previous = queryClient.getQueryData<ListingDetail>(listingsKeys.detail(id));
      if (previous) queryClient.setQueryData(listingsKeys.detail(id), { ...previous, saved: save });
      return { previous };
    },
    onError: (_error, _save, context) => {
      if (context?.previous) queryClient.setQueryData(listingsKeys.detail(id), context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [...listingsKeys.all, 'list'] });
    },
  });
}

/** İletişim butonu: ilan sahibine (kişi başına bir kez) "ilgilenen var" bildirimi */
export function useListingInterest(id: string) {
  return useMutation({
    mutationFn: async () =>
      (await api.post<ApiResponse<{ notified: boolean }>>(`/listings/${id}/interest`)).data.data,
  });
}
