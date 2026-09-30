import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/**
 * ÖRNEK PANEL API KATMANI — Sahibi: Üye 1
 * Tipler @kampus/api-types'tan, istekler ortak api istemcisinden, sorgu anahtarı [modül, tür, parametre].
 */
export type Link = Schemas['LinkDto'];
export type CreateLinkInput = Schemas['CreateLinkDto'];
export type UpdateLinkInput = Schemas['UpdateLinkDto'];

export const adminLinksKeys = {
  all: ['admin', 'links'] as const,
  list: (page: number, limit: number) => [...adminLinksKeys.all, 'list', { page, limit }] as const,
};

export function useAdminLinks(page: number, limit: number) {
  return useQuery({
    queryKey: adminLinksKeys.list(page, limit),
    queryFn: async () => {
      const response = await api.get<ApiListResponse<Link>>('/admin/links', {
        params: { page, limit },
      });
      return response.data;
    },
    placeholderData: keepPreviousData,
  });
}

export function useSaveLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: CreateLinkInput | UpdateLinkInput;
    }) => {
      const response = id
        ? await api.patch<ApiResponse<Link>>(`/admin/links/${id}`, input)
        : await api.post<ApiResponse<Link>>('/admin/links', input);
      return response.data.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminLinksKeys.all }),
  });
}

export function useDeleteLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/links/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminLinksKeys.all }),
  });
}
