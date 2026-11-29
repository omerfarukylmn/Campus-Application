import { Role } from '@kampus/shared';
import { usePreferences } from '../preferences';
import { useAuthStore } from './auth-store';

/**
 * Ekranlarda oturum bilgisi: const { user, isSignedIn, isGuest, hasRole } = useAuth();
 * hasRole yalnızca arayüzü gizlemek içindir; asıl yetki kontrolü backend'dedir.
 * Giriş isteyen bir işlemde misafiri giriş ekranına göndermek için: router.push('/login')
 */
export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const guest = usePreferences((state) => state.guest);

  const hasRole = (...roles: Role[]): boolean =>
    !!user && (user.roles.includes(Role.ADMIN) || roles.some((role) => user.roles.includes(role)));

  return { user, isSignedIn: user !== null, isGuest: user === null && guest, hasRole };
}
