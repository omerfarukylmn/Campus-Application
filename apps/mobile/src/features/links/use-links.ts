import type { Schemas } from '@kampus/api-types';
import type { ApiResponse } from '@kampus/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';

/**
 * ÖRNEK FEATURE HOOK'U — tüm modüller bu kalıbı izler:
 * tip @kampus/api-types'tan, istek ortak `api` istemcisinden, önbellek TanStack Query'den,
 * sorgu anahtarı [modül, tür, parametre] kuralıyla.
 */
export type Link = Schemas['LinkDto'];

export const linksKeys = {
  all: ['links'] as const,
  list: () => [...linksKeys.all, 'list'] as const,
};

export function useLinks() {
  return useQuery({
    queryKey: linksKeys.list(),
    queryFn: async () => {
      const response = await api.get<ApiResponse<Link[]>>('/links');
      return response.data.data;
    },
  });
}
