import { Role } from '@kampus/shared';
import { useAuth } from '@/core/auth/use-auth';

/**
 * Yemekhanede personel fiyatı mı ödenir? Personel rolü olup öğrenci olmayanlar personel fiyatı öder;
 * hem öğrenci hem personel olan (ör. araştırma görevlisi öğrenci) öğrenci fiyatını görür.
 */
export function useStaffPrice(): boolean {
  const { user } = useAuth();
  return !!user && user.roles.includes(Role.STAFF) && !user.roles.includes(Role.STUDENT);
}
