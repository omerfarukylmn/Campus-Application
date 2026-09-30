import type { ApiErrorBody } from '@kampus/shared';
import { QueryClient } from '@tanstack/react-query';
import axios, { isAxiosError } from 'axios';
import { clearToken, getToken } from './auth';

/**
 * Panelin TEK API istemcisi — Sahibi: Üye 1. Yeni axios örneği oluşturmayın.
 *   const { data } = await api.get<ApiListResponse<Link>>('/admin/links', { params: { page, limit } });
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1',
  timeout: 15_000,
});

api.interceptors.request.use((request) => {
  const token = getToken();
  if (token) request.headers.Authorization = `Bearer ${token}`;
  return request;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (isAxiosError(error) && error.response?.status === 401) {
      clearToken();
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(error);
  },
);

/** API hatasından kullanıcıya gösterilecek Türkçe mesajı çıkarır. */
export function errorMessage(error: unknown): string {
  if (isAxiosError<ApiErrorBody>(error)) {
    return error.response?.data?.error?.message ?? 'Sunucuya ulaşılamadı';
  }
  return 'Beklenmeyen bir hata oluştu';
}

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});
