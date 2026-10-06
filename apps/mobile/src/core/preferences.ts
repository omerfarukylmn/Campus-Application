import { foldSearchText } from '@kampus/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { secureStorage } from './secure-storage';

export type ThemePreference = 'system' | 'light' | 'dark';

/** Arama ekranında tutulan son aramalar */
const MAX_RECENT_SEARCHES = 8;

interface PreferencesState {
  /** Ayarlar → Tema; 'system' telefonun ayarını izler */
  theme: ThemePreference;
  /** Tanıtım ekranları bir kez gösterilir */
  seenOnboarding: boolean;
  /** "Misafir olarak devam et" seçildi; giriş yapılınca false olur */
  guest: boolean;
  /** Arama ekranındaki "Son aramalar" (en yeni başta) */
  recentSearches: string[];
  setTheme: (theme: ThemePreference) => void;
  completeOnboarding: () => void;
  setGuest: (guest: boolean) => void;
  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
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
      recentSearches: [],
      setTheme: (theme) => set({ theme }),
      completeOnboarding: () => set({ seenOnboarding: true }),
      setGuest: (guest) => set({ guest }),
      addRecentSearch: (query) =>
        set(({ recentSearches }) => {
          const value = query.trim();
          if (!value) return {};
          const key = foldSearchText(value);
          const rest = recentSearches.filter((item) => foldSearchText(item) !== key);
          return { recentSearches: [value, ...rest].slice(0, MAX_RECENT_SEARCHES) };
        }),
      removeRecentSearch: (query) =>
        set(({ recentSearches }) => ({
          recentSearches: recentSearches.filter((item) => item !== query),
        })),
      clearRecentSearches: () => set({ recentSearches: [] }),
    }),
    { name: 'kampus-preferences', storage: secureStorage },
  ),
);
