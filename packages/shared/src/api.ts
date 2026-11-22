/**
 * API yanıt zarfı. Backend her başarılı yanıtı bu şekle sokar (ResponseInterceptor),
 * her hatayı ApiErrorBody şekline sokar (AllExceptionsFilter).
 */

export const PAGINATION = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 50,
} as const;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
}

export interface ApiResponse<T> {
  data: T;
}

export interface ApiListResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details: unknown[];
  };
}

/**
 * Tüm modüllerin kullandığı genel hata kodları. Modüle özgü kodlar modülün kendi
 * <modul>.errors.ts dosyasında, modül önekiyle tanımlanır (ör. EVENT_NOT_FOUND).
 */
export const CommonErrorCode = {
  BAD_REQUEST: 'BAD_REQUEST',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  /** Metinde küfür, hakaret vb. var; details[0] = { field, word?, reason?, source } */
  CONTENT_REJECTED: 'CONTENT_REJECTED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;
export type CommonErrorCode = (typeof CommonErrorCode)[keyof typeof CommonErrorCode];
