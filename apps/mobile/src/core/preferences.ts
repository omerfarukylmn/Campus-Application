import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { secureStorage } from './secure-storage';

export type ThemePreference = 'system' | 'light' | 'dark';

interface PreferencesState {
  /** Ayarlar → Tema; 'system' telefonun ayarını izler */
  theme: ThemePreference;
  /** Tanıtım ekranları bir kez gösterilir */
  seenOnboarding: boolean;
  /** "Misafir olarak devam et" seçildi; giriş yapılınca false olur */
  guest: boolean;
  setTheme: (theme: ThemePreference) => void;
  completeOnboarding: () => void;
  setGuest: (guest: boolean) => void;
}

/**
 * Cihazdaki tercihler — Sahibi: Üye 4
 * Sunucuya gitmeyen, yalnızca bu telefonda tutulan ayarlar. Bildirim tercihleri sunucuda (notifications).
 */
export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      seenOnboarding: false,
      guest: false,
      setTheme: (theme) => set({ theme }),
      completeOnboarding: () => set({ seenOnboarding: true }),
      setGuest: (guest) => set({ guest }),
    }),
    { name: 'kampus-preferences', storage: secureStorage },
  ),
);
