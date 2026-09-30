import type { ApiErrorBody } from '@kampus/shared';
import { isAxiosError } from 'axios';

/** Ekranların gördüğü tek hata tipi. message her zaman kullanıcıya gösterilebilir Türkçe metindir. */
export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown[];

  constructor(status: number, code: string, message: string, details: unknown[] = []) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function toApiClientError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error;

  if (isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data?.error;
    if (body) {
      return new ApiClientError(error.response?.status ?? 0, body.code, body.message, body.details);
    }
    if (!error.response) {
      return new ApiClientError(
        0,
        'NETWORK_ERROR',
        'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.',
      );
    }
    return new ApiClientError(error.response.status, 'HTTP_ERROR', 'Beklenmeyen bir hata oluştu.');
  }

  return new ApiClientError(0, 'UNKNOWN_ERROR', 'Beklenmeyen bir hata oluştu.');
}
