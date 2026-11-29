import type { Schemas } from '@kampus/api-types';
import {
  type ApiResponse,
  MEDIA_CONTENT_TYPES,
  MEDIA_RULES,
  type MediaContentType,
  type MediaPurpose,
} from '@kampus/shared';
import { File, UploadType } from 'expo-file-system';
import { Platform } from 'react-native';
import { api } from '@/core/api/client';

/** Fotoğraf yükleme — Sahibi: Üye 7 */
type UploadTarget = Schemas['MediaUploadTargetDto'];

/** Neden yüklenemedi: tür, boyut, sunucunun cevabı ya da bağlantı */
export type PhotoUploadReason = 'type' | 'size' | 'server' | 'network';

export class PhotoUploadError extends Error {
  constructor(
    readonly reason: PhotoUploadReason,
    detail?: string,
  ) {
    super(detail ? `${reason}: ${detail}` : reason);
  }
}

const isAllowed = (type: string): type is MediaContentType =>
  (MEDIA_CONTENT_TYPES as readonly string[]).includes(type);

const EXTENSION_TYPES: Record<string, MediaContentType> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** Seçilen dosyanın türü: önce seçicinin söylediği, yoksa dosya adının uzantısı */
function contentTypeOf(uri: string, mimeType?: string | null): string {
  const given = mimeType?.toLowerCase();
  if (given) return given === 'image/jpg' ? 'image/jpeg' : given;
  const ext = /\.([a-z0-9]+)(?:\?.*)?$/i.exec(uri)?.[1]?.toLowerCase() ?? '';
  return EXTENSION_TYPES[ext] ?? 'image/jpeg';
}

async function requestTarget(
  purpose: MediaPurpose,
  contentType: MediaContentType,
  size: number,
): Promise<UploadTarget> {
  return (
    await api.post<ApiResponse<UploadTarget>>('/media/uploads', { purpose, contentType, size })
  ).data.data;
}

/**
 * Seçilen fotoğrafı yükler ve adresini döndürür: önce API'den yükleme adresi alınır, dosya o adrese
 * PUT ile gönderilir (sunucunun diski ya da bulut deposu). Dönen adres kayda (ilan, profil…) yazılır.
 * Telefonda dosya expo-file-system ile doğrudan gönderilir (fetch(file://) ile Blob okumak Android'de
 * güvenilir değil); web önizlemesinde tarayıcının Blob'u kullanılır.
 */
export async function uploadPhoto(
  asset: { uri: string; mimeType?: string | null; fileSize?: number | null },
  purpose: MediaPurpose,
): Promise<string> {
  if (Platform.OS === 'web') return uploadFromBrowser(asset, purpose);

  const file = new File(asset.uri);
  const contentType = contentTypeOf(asset.uri, asset.mimeType ?? file.type);
  if (!isAllowed(contentType)) throw new PhotoUploadError('type', contentType);
  let size = asset.fileSize ?? 0;
  if (!size) {
    try {
      size = file.size;
    } catch {
      throw new PhotoUploadError('network', 'dosya okunamadı');
    }
  }
  if (size > MEDIA_RULES.MAX_BYTES) throw new PhotoUploadError('size');

  const target = await requestTarget(purpose, contentType, size);
  let status: number;
  try {
    status = (
      await file.upload(target.uploadUrl, {
        httpMethod: target.method as 'PUT',
        uploadType: UploadType.BINARY_CONTENT,
        headers: target.headers,
        mimeType: contentType,
      })
    ).status;
  } catch (error) {
    throw new PhotoUploadError('network', error instanceof Error ? error.message : undefined);
  }
  if (status < 200 || status >= 300) throw new PhotoUploadError('server', String(status));
  return target.fileUrl;
}

async function uploadFromBrowser(
  asset: { uri: string; mimeType?: string | null },
  purpose: MediaPurpose,
): Promise<string> {
  const blob = await (await fetch(asset.uri)).blob();
  const contentType = contentTypeOf(asset.uri, asset.mimeType || blob.type);
  if (!isAllowed(contentType)) throw new PhotoUploadError('type', contentType);
  if (blob.size > MEDIA_RULES.MAX_BYTES) throw new PhotoUploadError('size');
  const target = await requestTarget(purpose, contentType, blob.size);
  let response: Response;
  try {
    response = await fetch(target.uploadUrl, {
      method: target.method,
      headers: target.headers,
      body: blob,
    });
  } catch (error) {
    throw new PhotoUploadError('network', error instanceof Error ? error.message : undefined);
  }
  if (!response.ok) throw new PhotoUploadError('server', String(response.status));
  return target.fileUrl;
}
