import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';

/** Topluluklar — Sahibi: Üye 3 */
export type CommunitySummary = Schemas['CommunitySummaryDto'];
export type Community = Schemas['CommunityDto'];
export type CommunityCategory = Schemas['CommunityCategory'];
export type CommunityInfoInput = Schemas['UpdateCommunityInfoDto'];
type Follow = Schemas['FollowDto'];

export interface CommunityFilters {
  search?: string;
  category?: CommunityCategory;
  following?: boolean;
}

export const communitiesKeys = {
  all: ['communities'] as const,
  list: (filters: CommunityFilters) => [...communitiesKeys.all, 'list', filters] as const,
  managed: () => [...communitiesKeys.all, 'managed'] as const,
  detail: (id: string) => [...communitiesKeys.all, 'detail', id] as const,
};

export function useCommunities(filters: CommunityFilters) {
  return useInfiniteQuery({
    queryKey: communitiesKeys.list(filters),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<ApiListResponse<CommunitySummary>>('/communities', {
          params: { ...filters, page: pageParam, limit: 30 },
        })
      ).data,
    getNextPageParam: (last) =>
      last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.data),
  });
}

/** Yönettiğim topluluklar (topluluk yöneticisi değilse boş) */
export function useManagedCommunities(enabled: boolean) {
  return useQuery({
    queryKey: communitiesKeys.managed(),
    queryFn: async () =>
      (await api.get<ApiResponse<CommunitySummary[]>>('/communities/managed')).data.data,
    enabled,
  });
}

export function useCommunity(id: string) {
  return useQuery({
    queryKey: communitiesKeys.detail(id),
    queryFn: async () => (await api.get<ApiResponse<Community>>(`/communities/${id}`)).data.data,
    enabled: !!id,
  });
}

/** Takip et / bırak: düğme hemen değişir, hata olursa geri döner */
export function useToggleFollow(id: string) {
  return useMutation({
    mutationFn: async (follow: boolean) =>
      follow
        ? (await api.post<ApiResponse<Follow>>(`/communities/${id}/follow`)).data.data
        : (await api.delete<ApiResponse<Follow>>(`/communities/${id}/follow`)).data.data,
    onMutate: (follow) => {
      const previous = queryClient.getQueryData<Community>(communitiesKeys.detail(id));
      if (previous) {
        queryClient.setQueryData<Community>(communitiesKeys.detail(id), {
          ...previous,
          following: follow,
          followerCount: previous.followerCount + (follow ? 1 : -1),
        });
      }
      return { previous };
    },
    onError: (_error, _follow, context) => {
      if (context?.previous) queryClient.setQueryData(communitiesKeys.detail(id), context.previous);
    },
    onSuccess: (state) => {
      queryClient.setQueryData<Community>(communitiesKeys.detail(id), (old) =>
        old ? { ...old, ...state } : old,
      );
      void queryClient.invalidateQueries({ queryKey: [...communitiesKeys.all, 'list'] });
      void queryClient.invalidateQueries({ queryKey: ['events', 'detail'] });
    },
  });
}

export function useUpdateCommunityInfo(id: string) {
  return useMutation({
    mutationFn: async (input: CommunityInfoInput) =>
      (await api.patch<ApiResponse<Community>>(`/communities/${id}`, input)).data.data,
    onSuccess: (community) => {
      queryClient.setQueryData(communitiesKeys.detail(id), community);
    },
  });
}
