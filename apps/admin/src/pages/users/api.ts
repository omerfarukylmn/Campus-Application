import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse, Role } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Kullanıcılar, roller ve bölümler — Sahibi: Üye 2 */
export type UserAdmin = Schemas['UserAdminDto'];
export type Department = Schemas['DepartmentDto'];
export type DepartmentInput = Schemas['CreateDepartmentDto'];
export type UserStatus = 'active' | 'suspended' | 'unverified';

export interface UserFilters {
  page: number;
  limit: number;
  search?: string;
  role?: Role;
  status?: UserStatus;
}

export const adminUsersKeys = {
  all: ['admin', 'users'] as const,
  list: (filters: UserFilters) => [...adminUsersKeys.all, 'list', filters] as const,
  departments: (page: number) => ['admin', 'departments', 'list', { page }] as const,
};

export function useAdminUsers(filters: UserFilters) {
  return useQuery({
    queryKey: adminUsersKeys.list(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<UserAdmin>>('/admin/users', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}

function useUserMutation<T>(fn: (input: T) => Promise<UserAdmin>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminUsersKeys.all }),
  });
}

export const useSetRoles = () =>
  useUserMutation(
    async ({ id, roles }: { id: string; roles: Role[] }) =>
      (await api.put<ApiResponse<UserAdmin>>(`/admin/users/${id}/roles`, { roles })).data.data,
  );

export const useSuspendUser = () =>
  useUserMutation(
    async ({ id, reason }: { id: string; reason: string }) =>
      (await api.post<ApiResponse<UserAdmin>>(`/admin/users/${id}/suspend`, { reason })).data.data,
  );

export const useUnsuspendUser = () =>
  useUserMutation(
    async (id: string) =>
      (await api.post<ApiResponse<UserAdmin>>(`/admin/users/${id}/unsuspend`)).data.data,
  );

export function useAdminDepartments(page: number) {
  return useQuery({
    queryKey: adminUsersKeys.departments(page),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<Department>>('/admin/departments', {
          params: { page, limit: 50, sort: 'faculty' },
        })
      ).data,
    placeholderData: keepPreviousData,
  });
}

export function useSaveDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: DepartmentInput }) =>
      id
        ? (await api.patch<ApiResponse<Department>>(`/admin/departments/${id}`, input)).data.data
        : (await api.post<ApiResponse<Department>>('/admin/departments', input)).data.data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'departments'] }),
  });
}

export function useDeleteDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/departments/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'departments'] }),
  });
}
