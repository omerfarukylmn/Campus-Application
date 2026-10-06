import { useSyncExternalStore } from 'react';
import { useAuthStore } from './auth/auth-store';
import { usePreferences } from './preferences';

const stores = [useAuthStore, usePreferences];
const allHydrated = () => stores.every((store) => store.persist.hasHydrated());
const subscribe = (onChange: () => void) => {
  const unsubscribers = stores.map((store) => store.persist.onFinishHydration(onChange));
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
};

/**
 * Oturum ve tercihler telefondan okunana kadar false döner. Kök yerleşim bu sırada açılış ekranını
 * gösterir; böylece giriş yapmış kullanıcı bir anlığına giriş ekranını görmez. Sahibi: Üye 4
 */
export function useStoresHydrated(): boolean {
  return useSyncExternalStore(subscribe, allHydrated, allHydrated);
}
