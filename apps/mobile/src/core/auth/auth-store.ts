import type { Role } from '@kampus/shared';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface SessionUser {
  id: string;
  fullName: string;
  roles: Role[];
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: SessionUser | null;
  /** Giriş sonrası auth modülü (Üye 2) çağırır */
  setSession: (session: { accessToken: string; refreshToken: string; user: SessionUser }) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  signOut: () => void;
}

const secureStorage = createJSONStorage(() => ({
  getItem: (name: string) => SecureStore.getItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
}));

/**
 * Oturum durumu — Sahibi: Üye 4 (altyapı), içerik: Üye 2 (auth)
 * Zustand YALNIZCA global istemci durumu için (oturum, tercihler) ve yalnızca src/core/ altında kullanılır.
 * Sunucu verisi TanStack Query'de tutulur.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: ({ accessToken, refreshToken, user }) => set({ accessToken, refreshToken, user }),
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      signOut: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    { name: 'kampus-session', storage: secureStorage },
  ),
);
