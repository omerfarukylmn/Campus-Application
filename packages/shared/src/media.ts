/**
 * Fotoğraf yükleme kuralları — Sahibi: Üye 7
 * Telefon önce POST /media/uploads ile yükleme adresi alır, dosyayı o adrese PUT ile gönderir,
 * sonra dönen fileUrl'i ilana (veya başka kayda) yazar. Dosya API'nin iş mantığından geçmez.
 */

/** Yüklemenin nereye bağlanacağı (anahtarın ilk klasörü) */
/** AVATAR: profil fotoğrafı, COVER: profildeki kapak fotoğrafı */
export const MEDIA_PURPOSES = ['LISTING', 'EVENT', 'AVATAR', 'COVER'] as const;
export type MediaPurpose = (typeof MEDIA_PURPOSES)[number];

export const MEDIA_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type MediaContentType = (typeof MEDIA_CONTENT_TYPES)[number];

export const MEDIA_RULES = {
  /** Fotoğraf başına en fazla 10 MB */
  MAX_BYTES: 10 * 1024 * 1024,
  /** Yükleme adresi bu kadar dakika geçerli */
  UPLOAD_TTL_MINUTES: 15,
  /** Hiçbir kayda bağlanmayan yükleme bu kadar saat sonra silinir */
  ORPHAN_HOURS: 24,
} as const;

export const MEDIA_EXTENSIONS: Record<MediaContentType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
