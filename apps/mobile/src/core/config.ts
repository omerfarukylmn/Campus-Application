import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 3000;

/**
 * Geliştirmede uygulamayı açan bilgisayarın adresi (Expo'nun QR kodundaki IP, ör. 192.168.1.20:8081).
 * API de aynı bilgisayarda çalıştığı için aynı Wi-Fi'deki telefon ayar yapmadan ona bağlanır.
 * Tünelle açıldıysa (…exp.direct) bu adres API'ye gitmez; o zaman EXPO_PUBLIC_API_URL verilir.
 */
function devMachineApiUrl(): string | null {
  if (!__DEV__ || Platform.OS === 'web') return null;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.exp.direct')) {
    return null;
  }
  return `http://${host}:${API_PORT}/api/v1`;
}

/**
 * API adresi:
 * 1. Web sürümünde "/api/v1" gibi göreli adres: sayfanın açıldığı adrese eklenir (pnpm sinif; uygulama
 *    ve API aynı adresten sunulur, tünel adresi değişse de yeniden derlemek gerekmez)
 * 2. EXPO_PUBLIC_API_URL (apps/mobile/.env, EAS derlemesi veya pnpm telefon betiği) — localhost değilse
 * 3. Geliştirmede bilgisayarın ağdaki adresi (telefonda localhost çalışmaz)
 * 4. localhost (web ve iOS simülatörü)
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv?.startsWith('/') && Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.origin}${fromEnv}`;
  }
  const pointsToLocalhost = !fromEnv || /\/\/(localhost|127\.0\.0\.1)[:/]/.test(fromEnv);
  if (fromEnv && !pointsToLocalhost) return fromEnv;
  return devMachineApiUrl() ?? fromEnv ?? `http://localhost:${API_PORT}/api/v1`;
}

/** Uygulama ayarları — Sahibi: Üye 4. Değerler apps/mobile/.env dosyasından (EXPO_PUBLIC_*) gelir. */
export const config = {
  apiUrl: resolveApiUrl(),
} as const;
