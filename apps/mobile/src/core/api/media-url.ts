import { config } from '@/core/config';

/** Yerel depodaki fotoğraf yolu: …/api/v1/media/files/<amaç>/<yıl>/<ay>/<ad> */
const LOCAL_MEDIA = /^https?:\/\/[^/]+(\/api\/v1\/media\/files\/[^?#]+)$/;
const apiOrigin = /^(https?:\/\/[^/]+)/.exec(config.apiUrl)?.[1] ?? '';

/**
 * Fotoğraf adresi — Sahibi: Üye 4
 * Geliştirmede fotoğraflar API'nin diskinde durur ve adres, yüklendiği andaki bilgisayar adresiyle
 * kaydedilir (ör. http://192.168.1.20:3000/... ya da pnpm phone'un geçici tünel adresi). Wi-Fi veya
 * tünel değişince eski fotoğraflar kırılmasın diye bu adresler telefonun şu an bağlandığı API'ye
 * çevrilir. Bulut deposundaki (S3/R2) adreslere dokunulmaz.
 */
export function mediaUri(uri: string | null | undefined): string | null | undefined {
  if (!uri || !apiOrigin) return uri;
  const path = LOCAL_MEDIA.exec(uri)?.[1];
  return path ? `${apiOrigin}${path}` : uri;
}
