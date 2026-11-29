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
  /** Fotoğraf deposu: local (sunucunun diski) veya s3 (Cloudflare R2, AWS S3 ...) */
  MEDIA_DRIVER: 'local' | 's3';
  /** local: dosyaların yazıldığı klasör (API klasörüne göre) */
  MEDIA_DIR: string;
  /**
   * Fotoğraf adreslerinin başı. local: API'nin dışarıdan görünen adresi (https://api.ornek.com);
   * boşsa isteğin geldiği adres kullanılır (yalnızca geliştirme; üretimde zorunlu).
   * s3: kovanın herkese açık adresi (zorunlu).
   */
  MEDIA_PUBLIC_URL?: string;
  S3_ENDPOINT?: string;
  S3_REGION: string;
  S3_BUCKET?: string;
  S3_ACCESS_KEY_ID?: string;
  S3_SECRET_ACCESS_KEY?: string;
  /**
   * Küfür/hakaret denetiminin yapay zekâ katmanı (console.anthropic.com → API Keys).
   * Boşsa yalnızca kelime listesi çalışır.
   */
  ANTHROPIC_API_KEY?: string;
  /** Denetimde kullanılan Claude modeli */
  MODERATION_MODEL: string;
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

  const mediaDriver = read('MEDIA_DRIVER') ?? 'local';
  if (!['local', 's3'].includes(mediaDriver)) errors.push('MEDIA_DRIVER local veya s3 olmalı');
  const mediaPublicUrl = read('MEDIA_PUBLIC_URL')?.replace(/\/+$/, '');
  if (mediaPublicUrl && !/^https?:\/\/\S+$/.test(mediaPublicUrl)) {
    errors.push('MEDIA_PUBLIC_URL http:// veya https:// ile başlamalı');
  }
  if (nodeEnv === 'production' && !mediaPublicUrl) {
    errors.push(
      'MEDIA_PUBLIC_URL üretimde zorunlu (ör. https://api.ornek.com); fotoğraf adresleri isteğin başlığından üretilmez',
    );
  }
  if (mediaDriver === 's3') {
    for (const key of ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']) {
      if (!read(key)) errors.push(`MEDIA_DRIVER=s3 iken ${key} zorunlu`);
    }
    if (!mediaPublicUrl)
      errors.push('MEDIA_DRIVER=s3 iken MEDIA_PUBLIC_URL zorunlu (kovanın açık adresi)');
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
    MAIL_FROM: read('MAIL_FROM') ?? 'Kampüs Cepte <no-reply@kampus.local>',
    EXPO_ACCESS_TOKEN: read('EXPO_ACCESS_TOKEN'),
    MEDIA_DRIVER: mediaDriver as Env['MEDIA_DRIVER'],
    MEDIA_DIR: read('MEDIA_DIR') ?? 'uploads',
    MEDIA_PUBLIC_URL: mediaPublicUrl,
    S3_ENDPOINT: read('S3_ENDPOINT')?.replace(/\/+$/, ''),
    S3_REGION: read('S3_REGION') ?? 'auto',
    S3_BUCKET: read('S3_BUCKET'),
    S3_ACCESS_KEY_ID: read('S3_ACCESS_KEY_ID'),
    S3_SECRET_ACCESS_KEY: read('S3_SECRET_ACCESS_KEY'),
    ANTHROPIC_API_KEY: read('ANTHROPIC_API_KEY'),
    MODERATION_MODEL: read('MODERATION_MODEL') ?? 'claude-haiku-5-5',
  };
}
