/** announcements modülüne özgü hata kodları. */
export const AnnouncementsErrorCode = {
  ANNOUNCEMENT_NOT_FOUND: 'ANNOUNCEMENT_NOT_FOUND',
  ANNOUNCEMENT_INVALID_DATES: 'ANNOUNCEMENT_INVALID_DATES',
  /** Personel bölüm duyurusu yazmak için profilinde bölüm seçmeli */
  ANNOUNCEMENT_NO_DEPARTMENT: 'ANNOUNCEMENT_NO_DEPARTMENT',
  /** Personel yalnızca kendi yazdığı duyuruyu düzenler / kaldırır */
  ANNOUNCEMENT_FORBIDDEN: 'ANNOUNCEMENT_FORBIDDEN',
  /** Siteden okunan duyuru bulunamadı (kaynak sitede silinmiş olabilir) */
  WEB_ANNOUNCEMENT_NOT_FOUND: 'WEB_ANNOUNCEMENT_NOT_FOUND',
  ANNOUNCEMENT_FEED_NOT_FOUND: 'ANNOUNCEMENT_FEED_NOT_FOUND',
} as const;
