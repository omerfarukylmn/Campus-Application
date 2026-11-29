/** media modülüne özgü hata kodları. */
export const MediaErrorCode = {
  MEDIA_TOO_LARGE: 'MEDIA_TOO_LARGE',
  MEDIA_TYPE_NOT_ALLOWED: 'MEDIA_TYPE_NOT_ALLOWED',
  MEDIA_UPLOAD_INVALID: 'MEDIA_UPLOAD_INVALID',
  MEDIA_UPLOAD_EXPIRED: 'MEDIA_UPLOAD_EXPIRED',
  MEDIA_ALREADY_UPLOADED: 'MEDIA_ALREADY_UPLOADED',
  MEDIA_NOT_FOUND: 'MEDIA_NOT_FOUND',
  /** Kayda yazılan fotoğraf bu kullanıcının yüklediği bir dosya değil (ya da yükleme bitmemiş) */
  MEDIA_NOT_OWNED: 'MEDIA_NOT_OWNED',
} as const;
