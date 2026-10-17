import { openApplication } from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';
import type { Link } from './use-links';

const PLAY_STORE_APP = /^https:\/\/play\.google\.com\/store\/apps\/details\?(?:.*&)?id=([\w.]+)/;

/** iPhone'da iosUrl, Android'de androidUrl (ör. mağazadaki uygulama sayfası); yoksa url */
export const urlFor = (link: Link) =>
  Platform.select({ ios: link.iosUrl, android: link.androidUrl, default: null }) ?? link.url;

/** Google Play uygulama adresindeki paket adı (com.asis.elazigulasim) */
export function androidPackageOf(url: string): string | null {
  return PLAY_STORE_APP.exec(url)?.[1] ?? null;
}

/**
 * Linki açar. Sahibi: Üye 1
 * Android'de link bir Google Play uygulama sayfasıysa ve uygulama yüklüyse uygulama doğrudan açılır
 * (paket adı app.config.ts → LAUNCHABLE_ANDROID_APPS listesinde olmalı); değilse mağaza sayfası açılır.
 * iPhone'da App Store sayfası açılır; uygulama yüklüyse orada "Aç" düğmesi çıkar.
 */
export async function openLink(link: Link): Promise<void> {
  const url = urlFor(link);
  const packageName = Platform.OS === 'android' ? androidPackageOf(url) : null;
  if (packageName) {
    try {
      openApplication(packageName);
      return;
    } catch {
      // Uygulama yüklü değil (veya Expo Go onu göremiyor): mağaza sayfasına düş
    }
  }
  await Linking.openURL(url);
}
