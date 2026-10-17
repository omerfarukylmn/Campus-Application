import type { Schemas } from '@kampus/api-types';
import type { ApiResponse } from '@kampus/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';

/** Başka bir kullanıcının profil sayfası — Sahibi: Üye 2 */
export type PublicProfile = Schemas['PublicProfileDto'];

export const usersKeys = {
  all: ['users'] as const,
  profile: (id: string) => [...usersKeys.all, 'profile', id] as const,
};

export function usePublicProfile(id: string) {
  return useQuery({
    queryKey: usersKeys.profile(id),
    queryFn: async () => (await api.get<ApiResponse<PublicProfile>>(`/users/${id}`)).data.data,
    enabled: !!id,
  });
}
