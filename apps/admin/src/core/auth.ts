/**
 * Panel oturumu — Sahibi: Üye 1 (altyapı), giriş akışı: Üye 2
 * Auth modülü hazır olana kadar giriş ekranına `pnpm --filter api dev-token ADMIN` çıktısı yapıştırılır.
 */
const TOKEN_KEY = 'kampus-admin-token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}
