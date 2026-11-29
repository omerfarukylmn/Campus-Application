import type { Schemas } from '@kampus/api-types';
import type { ApiResponse } from '@kampus/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';
import { useAuthStore } from '@/core/auth/auth-store';
import { useAuth } from '@/core/auth/use-auth';

/** Profil ve bölüm listesi — Sahibi: Üye 2 */
export type Profile = Schemas['ProfileDto'];
export type Department = Schemas['DepartmentDto'];
export type UpdateProfileInput = Schemas['UpdateProfileDto'];

export const profileKeys = {
  all: ['profile'] as const,
  me: () => [...profileKeys.all, 'me'] as const,
  departments: () => [...profileKeys.all, 'departments'] as const,
};

export function useMyProfile(enabled = true) {
  return useQuery({
    queryKey: profileKeys.me(),
    queryFn: async () => (await api.get<ApiResponse<Profile>>('/profile/me')).data.data,
    enabled,
  });
}

export type Duties = Profile['duties'];
const NO_DUTIES: Duties = { communities: 0, businesses: 0, dorms: 0 };

/**
 * Görevler: kişinin yönettiği topluluk, işletme ve yurt sayısı. Bunlar rol değildir; profildeki
 * "Yönettiğim topluluklar" gibi bölümler görev varsa görünür. Misafirde hepsi 0'dır.
 */
export function useDuties(): Duties {
  const { isSignedIn } = useAuth();
  return useMyProfile(isSignedIn).data?.duties ?? NO_DUTIES;
}

/** Kayıt formunda giriş yapılmadan da çalışır; bölüm listesi seyrek değiştiği için uzun süre önbellekte kalır */
export function useDepartments() {
  return useQuery({
    queryKey: profileKeys.departments(),
    queryFn: async () =>
      (await api.get<ApiResponse<Department[]>>('/profile/departments')).data.data,
    staleTime: 6 * 60 * 60 * 1000,
  });
}

export function useUpdateProfile() {
  return useMutation({
    mutationFn: async (input: UpdateProfileInput) =>
      (await api.patch<ApiResponse<Profile>>('/profile/me', input)).data.data,
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.me(), profile);
      useAuthStore.getState().updateUser({ fullName: profile.fullName });
    },
  });
}

/** Hesabı siler; başarılıysa oturum kapanır ve giriş ekranına dönülür */
export function useDeleteAccount() {
  return useMutation({
    mutationFn: async () => {
      await api.delete('/profile/me', { data: { confirm: true } });
    },
    onSuccess: () => {
      useAuthStore.getState().signOut();
      queryClient.clear();
    },
  });
}
