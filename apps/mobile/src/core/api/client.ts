import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../auth/auth-store';
import { config } from '../config';
import { toApiClientError } from './errors';

/**
 * Uygulamanın TEK API istemcisi — Sahibi: Üye 4
 * Yeni axios örneği oluşturmayın. Kullanım (feature hook'larında):
 *   const { data } = await api.get<ApiResponse<Link[]>>('/links');
 * Token ekleme, 401'de token yenileme ve hata dönüştürme burada yapılır.
 */
export const api = axios.create({
  baseURL: config.apiUrl,
  timeout: 15_000,
});

api.interceptors.request.use((request) => {
  const token = useAuthStore.getState().accessToken;
  if (token) request.headers.Authorization = `Bearer ${token}`;
  return request;
});

type RetriableRequest = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshing: Promise<string | null> | null = null;

/**
 * Refresh token ile yeni access token alır.
 * Sözleşme (auth modülü, Üye 2): POST /auth/refresh { refreshToken } → { data: { accessToken, refreshToken } }
 */
async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, setTokens, signOut } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    const response = await axios.post<{ data: { accessToken: string; refreshToken: string } }>(
      `${config.apiUrl}/auth/refresh`,
      { refreshToken },
    );
    setTokens(response.data.data.accessToken, response.data.data.refreshToken);
    return response.data.data.accessToken;
  } catch {
    signOut();
    return null;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableRequest | undefined;
    const canRetry =
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.startsWith('/auth/');

    if (!canRetry) throw toApiClientError(error);

    original._retry = true;
    refreshing ??= refreshAccessToken().finally(() => {
      refreshing = null;
    });
    const token = await refreshing;
    if (!token) throw toApiClientError(error);

    original.headers.Authorization = `Bearer ${token}`;
    return api(original);
  },
);
