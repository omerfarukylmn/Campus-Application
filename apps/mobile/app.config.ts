import { existsSync } from 'node:fs';
import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Ortama göre değişen uygulama ayarları — Sahibi: Üye 4
 * Sabit ayarlar app.json'da durur; bu dosya onları alır ve yalnızca gizli ya da derlemeye göre
 * değişen değerleri ekler. Değerler EAS ortam değişkenlerinden gelir (deploy/README.md → Mobil):
 * - GOOGLE_MAPS_ANDROID_API_KEY: Android'de Google haritası (iOS Apple Haritalar'ı kullanır)
 * - GOOGLE_SERVICES_JSON: Android push bildirimi için Firebase dosyası (EAS dosya değişkeni);
 *   yerelde ./google-services.json varsa o kullanılır
 * - EXPO_PUBLIC_API_URL: telefonun bağlanacağı API adresi
 * Expo Go ile geliştirirken bunların hiçbiri gerekmez.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const mapsKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON ??
    (existsSync('./google-services.json') ? './google-services.json' : undefined);

  // EAS sunucusundaki mağaza/deneme derlemesinde eksik ayar varsa derleme baştan dursun;
  // yoksa uygulama localhost'a bağlanmaya çalışan, haritası boş bir sürüm olarak çıkar
  const profile = process.env.EAS_BUILD_PROFILE;
  if (process.env.EAS_BUILD && profile && profile !== 'development') {
    const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? '';
    if (!apiUrl.startsWith('https://')) {
      throw new Error(
        `EXPO_PUBLIC_API_URL https:// ile başlamalı (şu an: "${apiUrl}"). ` +
          `EAS'te "${profile}" ortamına ekleyin: deploy/README.md → Mobil derleme`,
      );
    }
    if (process.env.EAS_BUILD_PLATFORM === 'android' && !mapsKey) {
      throw new Error(
        `GOOGLE_MAPS_ANDROID_API_KEY eksik; Android'de harita açılmaz. EAS'te "${profile}" ortamına ekleyin.`,
      );
    }
  }

  return {
    ...config,
    name: config.name ?? 'Kampüs Cepte',
    slug: config.slug ?? 'kampus-cepte',
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-maps', { androidGoogleMapsApiKey: mapsKey }],
    ],
  };
};
