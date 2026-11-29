import { CommonErrorCode } from '@kampus/shared';
import { ApiClientError } from '@/core/api/errors';

/** Sunucunun reddettiği metin: hangi alan ve kullanıcıya gösterilecek kibar mesaj */
export interface ContentRejection {
  /** body, title, description */
  field: string;
  message: string;
}

/**
 * Hata küfür/hakaret denetiminden geliyorsa (CONTENT_REJECTED) alanı ve mesajı döner, yoksa null.
 * Sahibi: Üye 1
 */
export function contentRejection(error: unknown): ContentRejection | null {
  if (!(error instanceof ApiClientError) || error.code !== CommonErrorCode.CONTENT_REJECTED) {
    return null;
  }
  const detail = error.details[0] as { field?: unknown } | undefined;
  return {
    field: typeof detail?.field === 'string' ? detail.field : '',
    message: error.message,
  };
}
