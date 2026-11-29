/** auth modülüne özgü hata kodları — Sahibi: Üye 2. Mobil ve panel bu kodlara göre ekran seçer. */
export const AuthErrorCode = {
  EMAIL_NOT_UNIVERSITY: 'EMAIL_NOT_UNIVERSITY',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  PASSWORD_WEAK: 'PASSWORD_WEAK',
  KVKK_REQUIRED: 'KVKK_REQUIRED',
  DEPARTMENT_NOT_FOUND: 'DEPARTMENT_NOT_FOUND',
  /** details: [{ remainingAttempts }] (hesap varsa) */
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  /** 429, details: [{ retryAfterSeconds }] */
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  /** 403, details: [{ resendAvailableAt }] — mobil doğrulama ekranına geçer */
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  /** details: [{ remainingAttempts }] */
  CODE_INVALID: 'CODE_INVALID',
  CODE_EXPIRED: 'CODE_EXPIRED',
  CODE_TOO_MANY_ATTEMPTS: 'CODE_TOO_MANY_ATTEMPTS',
  /** 429, details: [{ retryAfterSeconds }] */
  CODE_RESEND_TOO_SOON: 'CODE_RESEND_TOO_SOON',
  REFRESH_TOKEN_INVALID: 'REFRESH_TOKEN_INVALID',
  RESET_TOKEN_INVALID: 'RESET_TOKEN_INVALID',
  PASSWORD_INCORRECT: 'PASSWORD_INCORRECT',
} as const;
