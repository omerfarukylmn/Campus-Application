import { QueryClient } from '@tanstack/react-query';
import { ApiClientError } from './errors';

/**
 * Sunucu verisinin tek önbelleği — Sahibi: Üye 4
 * Sorgu anahtarı kuralı: [modül, tür, parametre] → ['events', 'list', filters], ['events', 'detail', id]
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (failureCount, error) => {
        // 4xx hatalarında tekrar denemenin anlamı yok
        if (error instanceof ApiClientError && error.status >= 400 && error.status < 500)
          return false;
        return failureCount < 2;
      },
    },
  },
});
