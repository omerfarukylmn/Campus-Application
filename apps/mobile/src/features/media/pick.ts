import type { TFunction } from 'i18next';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { ApiClientError } from '@/core/api/errors';
import { PhotoUploadError } from './api';

/** Fotoğraf seçici ayarları: sıkıştırılmış JPEG; iPhone'daki HEIC fotoğraflar JPEG'e çevrilir */
const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.7,
  exif: false,
  preferredAssetRepresentationMode:
    ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
};

export type PhotoSource = 'camera' | 'library';

/** Alt sayfa kapanırken seçici açılırsa iPhone'da görünmez; önce kapanması beklenir */
export const afterSheetClose = () =>
  new Promise((resolve) => setTimeout(resolve, Platform.OS === 'ios' ? 400 : 0));

/**
 * Kameradan çeker ya da galeriden seçer — Sahibi: Üye 7
 * Vazgeçilirse boş dizi, kamera izni verilmezse 'denied' döner.
 * crop verilirse tek fotoğraf seçilir ve o oranda kırpılır (profil fotoğrafı 1:1, kapak 3:1).
 */
export async function pickPhotos(
  source: PhotoSource,
  { limit = 1, crop }: { limit?: number; crop?: [number, number] } = {},
): Promise<ImagePicker.ImagePickerAsset[] | 'denied'> {
  const options: ImagePicker.ImagePickerOptions = crop
    ? { ...OPTIONS, allowsEditing: true, aspect: crop }
    : OPTIONS;
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return 'denied';
    // Arka kamera; web'de <input capture="environment"> olur ve telefon tarayıcısı kamerayı açar
    const result = await ImagePicker.launchCameraAsync({
      ...options,
      cameraType: ImagePicker.CameraType.back,
    });
    return result.canceled ? [] : result.assets;
  }
  const result = await ImagePicker.launchImageLibraryAsync(
    crop || limit <= 1
      ? options
      : {
          ...options,
          allowsMultipleSelection: true,
          selectionLimit: limit,
          orderedSelection: true,
        },
  );
  return result.canceled ? [] : result.assets;
}

/** Yükleme hatasının Türkçe açıklaması (neden yüklenmediği anlaşılsın) */
export function uploadErrorMessage(t: TFunction, error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof PhotoUploadError) {
    return t(`media.uploader.errors.${error.reason}`, {
      detail: error.message.split(': ')[1] ?? '',
    });
  }
  return t('media.uploader.uploadFailed');
}
