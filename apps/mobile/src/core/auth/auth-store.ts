import type { Role } from '@kampus/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { secureStorage } from '../secure-storage';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  roles: Role[];
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: SessionUser | null;
  /** Giriş ve e-posta doğrulama sonrası (features/auth) çağrılır */
  setSession: (session: { accessToken: string; refreshToken: string; user: SessionUser }) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  /** Profil düzenlenince ad değişirse oturumdaki kopya da güncellenir */
  updateUser: (patch: Partial<Omit<SessionUser, 'id'>>) => void;
  signOut: () => void;
}

/**
 * Oturum durumu — Sahibi: Üye 4 (altyapı), içerik: Üye 2 (auth)
 * Zustand YALNIZCA global istemci durumu için (oturum, tercihler) ve yalnızca src/core/ altında kullanılır.
 * Sunucu verisi TanStack Query'de tutulur. Anahtarlar telefonun güvenli deposunda (SecureStore) saklanır.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: ({ accessToken, refreshToken, user }) => set({ accessToken, refreshToken, user }),
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      updateUser: (patch) =>
        set((state) => (state.user ? { user: { ...state.user, ...patch } } : state)),
      signOut: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    { name: 'kampus-session', storage: secureStorage },
  ),
);
