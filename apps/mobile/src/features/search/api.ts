import type { Schemas } from '@kampus/api-types';
import { type ApiResponse, SEARCH_RULES } from '@kampus/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';

/** Genel arama — Sahibi: Üye 1 */
export type SearchResult = Schemas['SearchResultDto'];
export type SearchGroup = Schemas['SearchGroupDto'];
export type SearchHit = Schemas['SearchHitDto'];
export type SearchType = Schemas['SearchType'];

export const searchKeys = {
  all: ['search'] as const,
  results: (q: string, type?: SearchType) => [...searchKeys.all, 'results', { q, type }] as const,
};

/** Yazılan sorguyla arar; en az 2 harf yoksa istek atmaz. Yeni sonuç gelene kadar eskisi kalır. */
export function useSearch(query: string, type?: SearchType) {
  const q = query.trim();
  return useQuery({
    queryKey: searchKeys.results(q, type),
    queryFn: async () =>
      (await api.get<ApiResponse<SearchResult>>('/search', { params: { q, type } })).data.data,
    enabled: q.length >= SEARCH_RULES.QUERY_MIN,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
