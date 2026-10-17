/**
 * Giriş, kayıt ve profil kuralları — Sahibi: Üye 2
 * API (DTO doğrulaması) ve mobil (form doğrulaması) aynı kuralları buradan alır; ikisi ayrı yazılmaz.
 */
import { Role } from './enums.js';

/** Yalnızca bu alan adındaki e-postalarla kayıt olunabilir. */
export const UNIVERSITY_EMAIL_DOMAIN = 'firat.edu.tr';

export const AUTH_RULES = {
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 72,
  FULL_NAME_MIN_LENGTH: 3,
  FULL_NAME_MAX_LENGTH: 80,
  /** E-postaya gönderilen doğrulama / sıfırlama kodu */
  CODE_LENGTH: 6,
  CODE_TTL_MINUTES: 10,
  CODE_RESEND_SECONDS: 60,
  CODE_MAX_ATTEMPTS: 5,
  /** Üst üste bu kadar hatalı girişte hesap geçici olarak kilitlenir */
  LOGIN_MAX_FAILED: 5,
  LOGIN_LOCK_MINUTES: 15,
} as const;

/** Karşılaştırmadan önce e-postayı tek biçime getirir (boşluk ve büyük harf). */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Giriş kutusuna yazılanı e-postaya çevirir: "@" yoksa kullanıcı adıdır, sonuna @firat.edu.tr eklenir.
 * "omerfarukyelman" → "omerfarukyelman@firat.edu.tr". Kayıtta kullanılmaz (orada tam adres istenir).
 */
export function toLoginEmail(input: string): string {
  const value = normalizeEmail(input);
  return value.includes('@') ? value : `${value}@${UNIVERSITY_EMAIL_DOMAIN}`;
}

/** ad.soyad@firat.edu.tr veya 220260007@firat.edu.tr gibi üniversite adresi mi? */
export function isUniversityEmail(email: string): boolean {
  const value = normalizeEmail(email);
  const at = value.lastIndexOf('@');
  if (at < 1 || value.includes(' ')) return false;
  const local = value.slice(0, at);
  const domain = value.slice(at + 1);
  return domain === UNIVERSITY_EMAIL_DOMAIN && /^[a-z0-9._%+-]+$/.test(local);
}

/**
 * Öğrenci adresi mi? Fırat'ta öğrencinin adresi öğrenci numarasıdır (220260007@firat.edu.tr);
 * personelin adresi isimlidir (ad.soyad@firat.edu.tr, asengur@firat.edu.tr).
 */
export function isStudentEmail(email: string): boolean {
  const local = normalizeEmail(email).split('@')[0] ?? '';
  return /^\d+$/.test(local);
}

/**
 * Kayıtta verilen rol: numaralı adres öğrenci, isimli adres personel olur. Yönetici rolleri
 * sonradan Üyeler ekranından değiştirebilir (ör. hem öğrenci hem personel olan araştırma görevlisi).
 */
export function registrationRoleOf(email: string): typeof Role.STUDENT | typeof Role.STAFF {
  return isStudentEmail(email) ? Role.STUDENT : Role.STAFF;
}

/** Şifre kuralı: en az 8 karakter, en az bir harf ve bir rakam. */
export function isValidPassword(password: string): boolean {
  return (
    password.length >= AUTH_RULES.PASSWORD_MIN_LENGTH &&
    password.length <= AUTH_RULES.PASSWORD_MAX_LENGTH &&
    /\d/.test(password) &&
    /\p{L}/u.test(password)
  );
}

/** Şifre gücü göstergesi için 0–4 arası puan (0: kurala uymuyor, 4: çok güçlü). */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!isValidPassword(password)) return 0;
  let score = 1;
  if (password.length >= 12) score += 1;
  if (/\p{Lu}/u.test(password) && /\p{Ll}/u.test(password)) score += 1;
  if (/[^\p{L}\d]/u.test(password)) score += 1;
  return Math.min(score, 4) as 1 | 2 | 3 | 4;
}

/** Sınıf seçenekleri (kayıt ve profil). Ekranda gösterilen yazılar mobil i18n'dedir: profile.classYear.<değer> */
export const CLASS_YEARS = [
  'PREP',
  'YEAR_1',
  'YEAR_2',
  'YEAR_3',
  'YEAR_4',
  'YEAR_5',
  'YEAR_6',
  'MASTERS',
  'PHD',
] as const;
export type ClassYear = (typeof CLASS_YEARS)[number];

/** Profildeki ilgi alanları (en fazla MAX_INTERESTS). Yazılar: profile.interests.<değer> */
export const INTERESTS = [
  'SOFTWARE',
  'PHOTOGRAPHY',
  'HIKING',
  'CHESS',
  'MUSIC',
  'THEATRE',
  'BASKETBALL',
  'FOOTBALL',
  'ENTREPRENEURSHIP',
  'BOOK_CLUB',
  'VOLUNTEERING',
  'GAMING',
] as const;
export type Interest = (typeof INTERESTS)[number];
export const MAX_INTERESTS = 5;
