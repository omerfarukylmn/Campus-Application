import type { Schemas } from '@kampus/api-types';
import {
  type ApiResponse,
  MEDIA_CONTENT_TYPES,
  MEDIA_RULES,
  type MediaContentType,
  type MediaPurpose,
} from '@kampus/shared';
import { api } from '@/core/api/client';

/** Fotoğraf yükleme — Sahibi: Üye 7 */
type UploadTarget = Schemas['MediaUploadTargetDto'];

export class PhotoUploadError extends Error {}

const isAllowed = (type: string): type is MediaContentType =>
  (MEDIA_CONTENT_TYPES as readonly string[]).includes(type);

/**
 * Seçilen fotoğrafı yükler ve adresini döndürür: önce API'den yükleme adresi alınır, dosya o adrese
 * PUT ile gönderilir (sunucunun diski ya da bulut deposu). Dönen adres kayda (ilan ...) yazılır.
 */
export async function uploadPhoto(
  asset: { uri: string; mimeType?: string | null },
  purpose: MediaPurpose,
): Promise<string> {
  const blob = await (await fetch(asset.uri)).blob();
  const type = (asset.mimeType || blob.type || 'image/jpeg').toLowerCase();
  const contentType = type === 'image/jpg' ? 'image/jpeg' : type;
  if (!isAllowed(contentType)) throw new PhotoUploadError('type');
  if (blob.size > MEDIA_RULES.MAX_BYTES) throw new PhotoUploadError('size');
  const target = (
    await api.post<ApiResponse<UploadTarget>>('/media/uploads', {
      purpose,
      contentType,
      size: blob.size,
    })
  ).data.data;
  const response = await fetch(target.uploadUrl, {
    method: target.method,
    headers: target.headers,
    body: blob,
  });
  if (!response.ok) throw new PhotoUploadError(`status:${response.status}`);
  return target.fileUrl;
}
