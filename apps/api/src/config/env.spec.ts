import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.js';

const base = {
  DATABASE_URL: 'postgresql://kampus:kampus@localhost:5433/kampus',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
};

const production = {
  ...base,
  NODE_ENV: 'production',
  SMTP_URL: 'smtp://kullanici:sifre@smtp-relay.brevo.com:587',
  MEDIA_PUBLIC_URL: 'https://api.ornek.com/',
};

describe('validateEnv', () => {
  it('geliştirmede yalnızca veritabanı ve anahtar yeter; varsayılanlar dolar', () => {
    const env = validateEnv(base);
    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3000);
    expect(env.MEDIA_DRIVER).toBe('local');
    expect(env.MEDIA_PUBLIC_URL).toBeUndefined();
    // Yapay zekâ denetimi isteğe bağlı: anahtar yoksa yalnızca kelime listesi
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(env.MODERATION_MODEL).toBe('claude-haiku-5-5');
  });

  it('kısa JWT anahtarını reddeder', () => {
    expect(() => validateEnv({ ...base, JWT_ACCESS_SECRET: 'kisa' })).toThrow(/32 karakter/);
  });

  it('üretimde SMTP ve fotoğraf adresi ister', () => {
    expect(() => validateEnv({ ...base, NODE_ENV: 'production' })).toThrow(/SMTP_URL/);
    expect(() => validateEnv({ ...production, MEDIA_PUBLIC_URL: undefined })).toThrow(
      /MEDIA_PUBLIC_URL üretimde zorunlu/,
    );
  });

  it('üretim ayarları tamsa geçer, adresin sonundaki eğik çizgiyi atar', () => {
    const env = validateEnv(production);
    expect(env.NODE_ENV).toBe('production');
    expect(env.MEDIA_PUBLIC_URL).toBe('https://api.ornek.com');
  });

  it('s3 deposu için anahtarlar zorunlu', () => {
    expect(() => validateEnv({ ...production, MEDIA_DRIVER: 's3' })).toThrow(/S3_BUCKET/);
  });
});
