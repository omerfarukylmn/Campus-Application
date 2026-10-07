/** announcements modülüne özgü hata kodları. */
export const AnnouncementsErrorCode = {
  ANNOUNCEMENT_NOT_FOUND: 'ANNOUNCEMENT_NOT_FOUND',
  ANNOUNCEMENT_INVALID_DATES: 'ANNOUNCEMENT_INVALID_DATES',
  /** Siteden okunan duyuru bulunamadı (kaynak sitede silinmiş olabilir) */
  WEB_ANNOUNCEMENT_NOT_FOUND: 'WEB_ANNOUNCEMENT_NOT_FOUND',
  ANNOUNCEMENT_FEED_NOT_FOUND: 'ANNOUNCEMENT_FEED_NOT_FOUND',
} as const;
