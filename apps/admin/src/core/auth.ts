import { Role } from '@kampus/shared';

/**
 * Panel oturumu — Sahibi: Üye 1 (altyapı), giriş akışı: Üye 2
 * Erişim ve yenileme anahtarı tarayıcının localStorage'ında tutulur. Panele yalnızca ADMIN ve
 * MODERATOR girebilir; sayfaların asıl yetki kontrolü API'dedir.
 */
const SESSION_KEY = 'kampus-admin-session';

export interface PanelUser {
  id: string;
  email: string;
  fullName: string;
  roles: Role[];
}

interface PanelSession {
  accessToken: string;
  refreshToken: string;
  user: PanelUser;
}

export const PANEL_ROLES: readonly Role[] = [Role.ADMIN, Role.MODERATOR];

function read(): PanelSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as PanelSession) : null;
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  return read()?.accessToken ?? null;
}

export function getRefreshToken(): string | null {
  return read()?.refreshToken ?? null;
}

export function getUser(): PanelUser | null {
  return read()?.user ?? null;
}

export function setSession(session: PanelSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function setTokens(accessToken: string, refreshToken: string): void {
  const session = read();
  if (session) setSession({ ...session, accessToken, refreshToken });
}

export function clearToken(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function canUsePanel(roles: Role[]): boolean {
  return roles.some((role) => PANEL_ROLES.includes(role));
}
