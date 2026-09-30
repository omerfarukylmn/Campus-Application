/** Uygulama ayarları — Sahibi: Üye 4. Değerler apps/mobile/.env dosyasından (EXPO_PUBLIC_*) gelir. */
export const config = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1',
} as const;
