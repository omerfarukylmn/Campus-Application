import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Yurtlar — Sahibi: Üye 6 */
export type DormAdmin = Schemas['DormAdminDto'];
export type DormInput = Schemas['CreateDormDto'];
export type DormRoomInput = Schemas['DormRoomInputDto'];
export type DormType = Schemas['DormType'];
export type DormGender = Schemas['DormGender'];
export type DormRevision = Schemas['DormRevisionDto'];
export type DormSnapshot = Schemas['DormEditableSnapshotDto'];
export type RevisionStatus = Schemas['DormRevisionStatus'];
export type KykTariff = Schemas['KykTariffDto'];
export type KykTariffInput = Schemas['UpdateKykTariffDto'];

export interface DormFilters {
  page: number;
  limit: number;
  search?: string;
  type?: DormType;
  active?: boolean;
}

export interface RevisionFilters {
  page: number;
  limit: number;
  status: RevisionStatus;
}

export const adminDormsKeys = {
  all: ['admin', 'dorms'] as const,
  list: (filters: DormFilters) => [...adminDormsKeys.all, 'list', filters] as const,
  revisions: (filters: RevisionFilters) => [...adminDormsKeys.all, 'revisions', filters] as const,
  pendingCount: () => [...adminDormsKeys.all, 'pending-count'] as const,
  tariff: () => [...adminDormsKeys.all, 'tariff'] as const,
};

export function useAdminDorms(filters: DormFilters) {
  return useQuery({
    queryKey: adminDormsKeys.list(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<DormAdmin>>('/admin/dorms', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}

function useDormMutation<T, R>(fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminDormsKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useSaveDorm() {
  return useDormMutation(async ({ id, input }: { id?: string; input: DormInput }) => {
    const response = id
      ? await api.patch<ApiResponse<DormAdmin>>(`/admin/dorms/${id}`, input)
      : await api.post<ApiResponse<DormAdmin>>('/admin/dorms', input);
    return response.data.data;
  });
}

export function useDeleteDorm() {
  return useDormMutation(async (id: string) => {
    await api.delete(`/admin/dorms/${id}`);
  });
}

export function useSetDormManagers() {
  return useDormMutation(
    async ({ id, userIds }: { id: string; userIds: string[] }) =>
      (await api.put<ApiResponse<DormAdmin>>(`/admin/dorms/${id}/managers`, { userIds })).data.data,
  );
}

// ---------------------------------------------------------------- güncelleme talepleri

export function useDormRevisions(filters: RevisionFilters) {
  return useQuery({
    queryKey: adminDormsKeys.revisions(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<DormRevision>>('/admin/dorm-revisions', { params: filters }))
        .data,
    placeholderData: keepPreviousData,
  });
}

/** Onay kuyruğu sekmesindeki "bekleyen" sayısı */
export function usePendingDormRevisionCount() {
  return useQuery({
    queryKey: adminDormsKeys.pendingCount(),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<DormRevision>>('/admin/dorm-revisions', {
          params: { status: 'PENDING', limit: 1 },
        })
      ).data.meta.total,
  });
}

export function useApproveDormRevision() {
  return useDormMutation(
    async (id: string) =>
      (await api.post<ApiResponse<DormRevision>>(`/admin/dorm-revisions/${id}/approve`)).data.data,
  );
}

export function useRejectDormRevision() {
  return useDormMutation(
    async ({ id, reason }: { id: string; reason: string }) =>
      (
        await api.post<ApiResponse<DormRevision>>(`/admin/dorm-revisions/${id}/reject`, {
          reason,
        })
      ).data.data,
  );
}

// ---------------------------------------------------------------- KYK tarifesi

/** Henüz girilmediyse null */
export function useKykTariff() {
  return useQuery({
    queryKey: adminDormsKeys.tariff(),
    queryFn: async () =>
      (await api.get<ApiResponse<KykTariff | null>>('/admin/dorms/kyk-tariff')).data.data,
  });
}

export function useUpdateKykTariff() {
  return useDormMutation(
    async (input: KykTariffInput) =>
      (await api.put<ApiResponse<KykTariff>>('/admin/dorms/kyk-tariff', input)).data.data,
  );
}
