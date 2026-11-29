import type { ApiErrorBody } from '@kampus/shared';
import { QueryClient } from '@tanstack/react-query';
import axios, { type InternalAxiosRequestConfig, isAxiosError } from 'axios';
import { clearToken, getRefreshToken, getToken, setTokens } from './auth';

/**
 * Panelin TEK API istemcisi — Sahibi: Üye 1. Yeni axios örneği oluşturmayın.
 *   const { data } = await api.get<ApiListResponse<Link>>('/admin/links', { params: { page, limit } });
 * Erişim anahtarının süresi dolunca (401) yenileme anahtarıyla bir kez yeniler; olmazsa girişe döner.
 */
const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';
export const api = axios.create({ baseURL, timeout: 15_000 });

api.interceptors.request.use((request) => {
  const token = getToken();
  if (token) request.headers.Authorization = `Bearer ${token}`;
  return request;
});

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;
  try {
    const response = await axios.post<{ data: { accessToken: string; refreshToken: string } }>(
      `${baseURL}/auth/refresh`,
      { refreshToken },
    );
    setTokens(response.data.data.accessToken, response.data.data.refreshToken);
    return response.data.data.accessToken;
  } catch {
    return null;
  }
}

function toLogin() {
  clearToken();
  if (window.location.pathname !== '/login') window.location.assign('/login');
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!isAxiosError(error) || error.response?.status !== 401) return Promise.reject(error);
    const original = error.config as
      (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (!original || original._retry || original.url?.startsWith('/auth/')) {
      if (!original?.url?.startsWith('/auth/')) toLogin();
      return Promise.reject(error);
    }
    original._retry = true;
    refreshing ??= refreshAccessToken().finally(() => {
      refreshing = null;
    });
    const token = await refreshing;
    if (!token) {
      toLogin();
      return Promise.reject(error);
    }
    original.headers.Authorization = `Bearer ${token}`;
    return api(original);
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
