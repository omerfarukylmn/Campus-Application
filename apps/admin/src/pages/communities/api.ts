import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Topluluklar — Sahibi: Üye 3 */
export type CommunityAdmin = Schemas['CommunityAdminDto'];
export type CommunityInput = Schemas['CreateCommunityDto'];
export type CommunityCategory = Schemas['CommunityCategory'];
type UserAdmin = Schemas['UserAdminDto'];

export const adminCommunitiesKeys = {
  all: ['admin', 'communities'] as const,
  list: (page: number, search?: string) =>
    [...adminCommunitiesKeys.all, 'list', { page, search }] as const,
};

export function useAdminCommunities(page: number, limit: number, search?: string) {
  return useQuery({
    queryKey: adminCommunitiesKeys.list(page, search),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<CommunityAdmin>>('/admin/communities', {
          params: { page, limit, search },
        })
      ).data,
    placeholderData: keepPreviousData,
  });
}

function useCommunityMutation<T, R>(fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCommunitiesKeys.all }),
  });
}

export function useSaveCommunity() {
  return useCommunityMutation(async ({ id, input }: { id?: string; input: CommunityInput }) => {
    const response = id
      ? await api.patch<ApiResponse<CommunityAdmin>>(`/admin/communities/${id}`, input)
      : await api.post<ApiResponse<CommunityAdmin>>('/admin/communities', input);
    return response.data.data;
  });
}

export function useSetManagers() {
  return useCommunityMutation(
    async ({ id, userIds }: { id: string; userIds: string[] }) =>
      (
        await api.put<ApiResponse<CommunityAdmin>>(`/admin/communities/${id}/managers`, {
          userIds,
        })
      ).data.data,
  );
}

export function useDeleteCommunity() {
  return useCommunityMutation(async (id: string) => {
    await api.delete(`/admin/communities/${id}`);
  });
}

/** Yönetici seçerken kullanıcı arama (ad veya e-posta) */
export function useUserSearch(search: string) {
  return useQuery({
    queryKey: ['admin', 'users', 'search', search],
    queryFn: async () =>
      (
        await api.get<ApiListResponse<UserAdmin>>('/admin/users', {
          params: { search, limit: 10, status: 'active' },
        })
      ).data.data,
    enabled: search.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}
