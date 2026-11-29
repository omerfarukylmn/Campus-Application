/** listings modülüne özgü hata kodları. */
export const ListingsErrorCode = {
  LISTING_NOT_FOUND: 'LISTING_NOT_FOUND',
  LISTING_FORBIDDEN: 'LISTING_FORBIDDEN',
  /** Kaldırılmış (moderasyon) ilan düzenlenemez / yeniden yayınlanamaz */
  LISTING_REMOVED: 'LISTING_REMOVED',
  LISTING_NOT_ACTIVE: 'LISTING_NOT_ACTIVE',
  LISTING_ALREADY_ACTIVE: 'LISTING_ALREADY_ACTIVE',
  LISTING_LIMIT_REACHED: 'LISTING_LIMIT_REACHED',
  /** Türe göre zorunlu alan eksik ya da fazla (fiyat, durum, kayıp/bulundu ...) */
  LISTING_INVALID: 'LISTING_INVALID',
  LISTING_OWN: 'LISTING_OWN',
  /** Ev arkadaşı ilanı yalnızca öğrencilere açık (personel veremez) */
  LISTING_STUDENTS_ONLY: 'LISTING_STUDENTS_ONLY',
} as const;
