import { Platform } from 'react-native';
import { isExpoGoAndroid } from '@/core/runtime';

export type NotificationsModule = typeof import('expo-notifications');

/**
 * Telefon bildirimi modülüne güvenli erişim — Sahibi: Üye 3
 * Expo Go (Android) SDK 53'ten beri expo-notifications içermez; modülü içe aktarmak bile uygulamayı
 * açılışta düşürür. Bu yüzden expo-notifications dosyaların başında import edilmez, buradan alınır.
 * Desteklenmeyen ortamda (Expo Go Android, web) null döner: push kaydı ve izin satırı atlanır,
 * bildirimler uygulamadaki kutuda görünmeye devam eder. Mağaza derlemesinde (APK, TestFlight) vardır.
 */
export const notificationsAvailable =
  (Platform.OS === 'ios' || Platform.OS === 'android') && !isExpoGoAndroid;

let cached: NotificationsModule | null | undefined;

export function getNotifications(): NotificationsModule | null {
  if (cached === undefined) {
    // Yalnızca çağrıldığında yüklenir; desteklenmeyen ortamda hiç yüklenmez
    cached = notificationsAvailable ? (require('expo-notifications') as NotificationsModule) : null;
  }
  return cached;
}
