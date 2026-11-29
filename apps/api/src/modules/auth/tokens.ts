import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** Tahmin edilemez, URL'de güvenli rastgele anahtar (yenileme ve sıfırlama anahtarları) */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

/** Veritabanında ham anahtar yerine saklanan özet */
export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function hmac(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('hex');
}

/** İki özeti sabit sürede karşılaştırır */
export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
