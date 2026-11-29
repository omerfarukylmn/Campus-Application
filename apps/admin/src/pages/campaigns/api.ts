import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** İşletmeler ve kampanyalar — Sahibi: Üye 5 */
export type BusinessAdmin = Schemas['BusinessAdminDto'];
export type BusinessInput = Schemas['CreateBusinessDto'];
export type BusinessCategory = Schemas['BusinessCategory'];
export type CampaignAdmin = Schemas['CampaignAdminDto'];
export type ApprovalStatus = Schemas['ApprovalStatus'];

export interface CampaignFilters {
  page: number;
  limit: number;
  status?: ApprovalStatus;
  businessId?: string;
  search?: string;
}

export const adminBusinessesKeys = {
  all: ['admin', 'businesses'] as const,
  list: (page: number, search?: string) =>
    [...adminBusinessesKeys.all, 'list', { page, search }] as const,
  options: () => [...adminBusinessesKeys.all, 'options'] as const,
};

export const adminCampaignsKeys = {
  all: ['admin', 'campaigns'] as const,
  list: (filters: CampaignFilters) => [...adminCampaignsKeys.all, 'list', filters] as const,
  pendingCount: () => [...adminCampaignsKeys.all, 'pending-count'] as const,
};

export function useAdminBusinesses(page: number, limit: number, search?: string) {
  return useQuery({
    queryKey: adminBusinessesKeys.list(page, search),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<BusinessAdmin>>('/admin/businesses', {
          params: { page, limit, search },
        })
      ).data,
    placeholderData: keepPreviousData,
  });
}

/** Kampanya listesindeki işletme süzgeci (ilk 50 işletme, ada göre) */
export function useBusinessOptions(enabled: boolean) {
  return useQuery({
    queryKey: adminBusinessesKeys.options(),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<BusinessAdmin>>('/admin/businesses', {
          params: { limit: 50 },
        })
      ).data.data.map((b) => ({ value: b.id, label: b.name })),
    enabled,
  });
}

function useBusinessMutation<T, R>(fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminBusinessesKeys.all });
      void queryClient.invalidateQueries({ queryKey: adminCampaignsKeys.all });
    },
  });
}

export function useSaveBusiness() {
  return useBusinessMutation(async ({ id, input }: { id?: string; input: BusinessInput }) => {
    const response = id
      ? await api.patch<ApiResponse<BusinessAdmin>>(`/admin/businesses/${id}`, input)
      : await api.post<ApiResponse<BusinessAdmin>>('/admin/businesses', input);
    return response.data.data;
  });
}

export function useSetBusinessOwners() {
  return useBusinessMutation(
    async ({ id, userIds }: { id: string; userIds: string[] }) =>
      (await api.put<ApiResponse<BusinessAdmin>>(`/admin/businesses/${id}/owners`, { userIds }))
        .data.data,
  );
}

export function useDeleteBusiness() {
  return useBusinessMutation(async (id: string) => {
    await api.delete(`/admin/businesses/${id}`);
  });
}

export function useAdminCampaigns(filters: CampaignFilters) {
  return useQuery({
    queryKey: adminCampaignsKeys.list(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<CampaignAdmin>>('/admin/campaigns', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}

/** Onay kuyruğundaki "bekleyen" sayısı */
export function usePendingCampaignCount() {
  return useQuery({
    queryKey: adminCampaignsKeys.pendingCount(),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<CampaignAdmin>>('/admin/campaigns', {
          params: { status: 'PENDING', limit: 1 },
        })
      ).data.meta.total,
  });
}

function useReview<T>(fn: (input: T) => Promise<CampaignAdmin>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCampaignsKeys.all }),
  });
}

export function useApproveCampaign() {
  return useReview(
    async (id: string) =>
      (await api.post<ApiResponse<CampaignAdmin>>(`/admin/campaigns/${id}/approve`)).data.data,
  );
}

export function useRejectCampaign() {
  return useReview(
    async ({ id, reason }: { id: string; reason: string }) =>
      (await api.post<ApiResponse<CampaignAdmin>>(`/admin/campaigns/${id}/reject`, { reason })).data
        .data,
  );
}
