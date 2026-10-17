import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';

/** İşletmeler ve kampanyalar — Sahibi: Üye 5 */
export type CampaignSummary = Schemas['CampaignSummaryDto'];
export type CampaignDetail = Schemas['CampaignDto'];
export type ManagedCampaign = Schemas['ManagedCampaignDto'];
export type Business = Schemas['BusinessDto'];
export type BusinessCategory = Schemas['BusinessCategory'];
export type CreateCampaignInput = Schemas['CreateCampaignDto'];
export type UpdateCampaignInput = Schemas['UpdateCampaignDto'];
export type UpdateBusinessInput = Schemas['UpdateBusinessInfoDto'];

type Page<T> = ApiListResponse<T>;

export const campaignsKeys = {
  all: ['campaigns'] as const,
  list: (category?: BusinessCategory) => [...campaignsKeys.all, 'list', category ?? 'all'] as const,
  home: () => [...campaignsKeys.all, 'home'] as const,
  ofBusiness: (businessId: string) => [...campaignsKeys.all, 'business', businessId] as const,
  detail: (id: string) => [...campaignsKeys.all, 'detail', id] as const,
  managed: (businessId: string) => [...campaignsKeys.all, 'managed', businessId] as const,
};

export const businessesKeys = {
  all: ['businesses'] as const,
  detail: (id: string) => [...businessesKeys.all, 'detail', id] as const,
  managed: () => [...businessesKeys.all, 'managed'] as const,
};

const nextPage = <T>(last: Page<T>) =>
  last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined;

export function useCampaigns(category?: BusinessCategory) {
  return useInfiniteQuery({
    queryKey: campaignsKeys.list(category),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<CampaignSummary>>('/campaigns', {
          params: { category, page: pageParam, limit: 20 },
        })
      ).data,
    getNextPageParam: nextPage<CampaignSummary>,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.data),
      total: data.pages[0]?.meta.total ?? 0,
    }),
  });
}

/** Anasayfa şeridi */
export function useHomeCampaigns(limit = 6) {
  return useQuery({
    queryKey: campaignsKeys.home(),
    queryFn: async () =>
      (await api.get<Page<CampaignSummary>>('/campaigns', { params: { limit } })).data.data,
  });
}

export function useBusinessCampaigns(businessId: string) {
  return useQuery({
    queryKey: campaignsKeys.ofBusiness(businessId),
    queryFn: async () =>
      (await api.get<Page<CampaignSummary>>('/campaigns', { params: { businessId, limit: 20 } }))
        .data.data,
    enabled: !!businessId,
  });
}

export function useCampaign(id: string) {
  return useQuery({
    queryKey: campaignsKeys.detail(id),
    queryFn: async () => (await api.get<ApiResponse<CampaignDetail>>(`/campaigns/${id}`)).data.data,
    enabled: !!id,
  });
}

export function useBusiness(id: string) {
  return useQuery({
    queryKey: businessesKeys.detail(id),
    queryFn: async () => (await api.get<ApiResponse<Business>>(`/businesses/${id}`)).data.data,
    enabled: !!id,
  });
}

/** Profil → İşletmelerim (yalnızca işletme sahipliği görevi varsa istenir) */
export function useManagedBusinesses(enabled: boolean) {
  return useQuery({
    queryKey: businessesKeys.managed(),
    queryFn: async () => (await api.get<ApiResponse<Business[]>>('/businesses/managed')).data.data,
    enabled,
  });
}

export function useManagedCampaigns(businessId: string) {
  return useInfiniteQuery({
    queryKey: campaignsKeys.managed(businessId),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<ManagedCampaign>>('/campaigns/managed', {
          params: { businessId, page: pageParam, limit: 20 },
        })
      ).data,
    getNextPageParam: nextPage<ManagedCampaign>,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.data),
      total: data.pages[0]?.meta.total ?? 0,
    }),
    enabled: !!businessId,
  });
}

/** Sahibin işlerinden sonra kampanya ve işletme önbelleği tazelenir */
function refresh(campaign?: CampaignDetail) {
  if (campaign) queryClient.setQueryData(campaignsKeys.detail(campaign.id), campaign);
  void queryClient.invalidateQueries({ queryKey: campaignsKeys.all });
  void queryClient.invalidateQueries({ queryKey: businessesKeys.all });
}

export function useSaveCampaign() {
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: CreateCampaignInput | UpdateCampaignInput;
    }) =>
      id
        ? (await api.patch<ApiResponse<CampaignDetail>>(`/campaigns/${id}`, input)).data.data
        : (await api.post<ApiResponse<CampaignDetail>>('/campaigns', input)).data.data,
    onSuccess: refresh,
  });
}

function useCampaignAction(action: 'submit' | 'end') {
  return useMutation({
    mutationFn: async (id: string) =>
      (await api.post<ApiResponse<CampaignDetail>>(`/campaigns/${id}/${action}`)).data.data,
    onSuccess: refresh,
  });
}

export const useSubmitCampaign = () => useCampaignAction('submit');
export const useEndCampaign = () => useCampaignAction('end');

export function useDeleteCampaign() {
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/campaigns/${id}`);
    },
    onSuccess: () => refresh(),
  });
}

export type Reminder = Schemas['ReminderDto'];

/** "Hatırlat": kampanya başlayınca ve bitmesine bir gün kala bildirim gelir */
export function useCampaignReminder(id: string) {
  return useMutation({
    mutationFn: async (on: boolean) =>
      on
        ? (await api.post<ApiResponse<Reminder>>(`/campaigns/${id}/remind`)).data.data
        : (await api.delete<ApiResponse<Reminder>>(`/campaigns/${id}/remind`)).data.data,
    onSuccess: (reminder) => {
      queryClient.setQueryData<CampaignDetail>(campaignsKeys.detail(id), (campaign) =>
        campaign ? { ...campaign, reminding: reminder.reminding } : campaign,
      );
    },
  });
}

export function useUpdateBusiness(id: string) {
  return useMutation({
    mutationFn: async (input: UpdateBusinessInput) =>
      (await api.patch<ApiResponse<Business>>(`/businesses/${id}`, input)).data.data,
    onSuccess: (business) => {
      queryClient.setQueryData(businessesKeys.detail(id), business);
      void queryClient.invalidateQueries({ queryKey: businessesKeys.all });
      void queryClient.invalidateQueries({ queryKey: campaignsKeys.all });
    },
  });
}
