import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Uygulamanın nerede çalıştığı — Sahibi: Üye 4
 * Expo Go yalnızca deneme içindir ve bazı yerel özellikleri içermez:
 * - Android'de telefon bildirimi (push) yok (SDK 53'ten beri)
 * - Google Haritalar yok (SDK 52'den beri; iPhone'da Apple Haritalar çalışır)
 * Bunlar test APK'sında ve mağaza sürümünde çalışır.
 */
export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
export const isExpoGoAndroid = isExpoGo && Platform.OS === 'android';
