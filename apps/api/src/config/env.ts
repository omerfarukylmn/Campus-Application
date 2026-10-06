/**
 * Ortam değişkenlerinin doğrulaması. Sahibi: Üye 2
 * Yeni bir değişken gerekiyorsa değişiklik talebi açın: buraya ve .env.example'a birlikte eklenir.
 */
export interface Env {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  DATABASE_URL: string;
  JWT_ACCESS_SECRET: string;
  JWT_ACCESS_TTL: string;
  /** Yenileme anahtarının ömrü (gün) */
  JWT_REFRESH_TTL_DAYS: number;
  /** smtp://kullanici:sifre@sunucu:587 — boşsa e-postalar gönderilmez, terminale yazılır (yalnızca geliştirme) */
  SMTP_URL?: string;
  MAIL_FROM: string;
  /** Expo push erişim anahtarı (expo.dev → Access tokens). Boşsa push yine gider; üretimde önerilir */
  EXPO_ACCESS_TOKEN?: string;
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const errors: string[] = [];
  const read = (key: string): string | undefined => {
    const value = raw[key];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  };

  const databaseUrl = read('DATABASE_URL');
  if (!databaseUrl) errors.push('DATABASE_URL tanımlı değil');

  const jwtSecret = read('JWT_ACCESS_SECRET');
  if (!jwtSecret || jwtSecret.length < 32) {
    errors.push('JWT_ACCESS_SECRET en az 32 karakter olmalı');
  }

  const nodeEnv = read('NODE_ENV') ?? 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    errors.push('NODE_ENV development, test veya production olmalı');
  }

  const refreshDays = Number(read('JWT_REFRESH_TTL_DAYS') ?? 30);
  if (!Number.isInteger(refreshDays) || refreshDays < 1 || refreshDays > 365) {
    errors.push('JWT_REFRESH_TTL_DAYS 1 ile 365 arasında bir tam sayı olmalı');
  }

  const smtpUrl = read('SMTP_URL');
  if (nodeEnv === 'production' && !smtpUrl) {
    errors.push('SMTP_URL üretimde zorunlu (doğrulama kodları e-postayla gider)');
  }

  if (errors.length > 0) {
    throw new Error(`Ortam değişkenleri hatalı:\n- ${errors.join('\n- ')}`);
  }

  return {
    NODE_ENV: nodeEnv as Env['NODE_ENV'],
    PORT: Number(read('PORT') ?? 3000),
    DATABASE_URL: databaseUrl as string,
    JWT_ACCESS_SECRET: jwtSecret as string,
    JWT_ACCESS_TTL: read('JWT_ACCESS_TTL') ?? '15m',
    JWT_REFRESH_TTL_DAYS: refreshDays,
    SMTP_URL: smtpUrl,
    MAIL_FROM: read('MAIL_FROM') ?? 'Kampüs <no-reply@kampus.local>',
    EXPO_ACCESS_TOKEN: read('EXPO_ACCESS_TOKEN'),
  };
}
