import { Role } from '@kampus/shared';
import { useAuthStore } from './auth-store';

/**
 * Ekranlarda oturum bilgisi: const { user, isSignedIn, hasRole } = useAuth();
 * hasRole yalnızca arayüzü gizlemek içindir; asıl yetki kontrolü backend'dedir.
 */
export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);

  const hasRole = (...roles: Role[]): boolean =>
    !!user && (user.roles.includes(Role.ADMIN) || roles.some((role) => user.roles.includes(role)));

  return { user, isSignedIn: user !== null, hasRole, signOut };
}
