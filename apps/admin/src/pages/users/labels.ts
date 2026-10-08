import { formatDateTimeTr, Role } from '@kampus/shared';

/** Panelde rol ve sınıf adlarının Türkçesi */
export const ROLE_LABELS: Record<Role, string> = {
  GUEST: 'Misafir',
  STUDENT: 'Öğrenci',
  COMMUNITY_MANAGER: 'Topluluk yöneticisi',
  BUSINESS: 'İşletme',
  MODERATOR: 'Moderatör',
  ADMIN: 'Yönetici',
  STAFF: 'Personel',
  DORM_MANAGER: 'Yurt yetkilisi',
};

export const ROLE_COLORS: Partial<Record<Role, string>> = {
  ADMIN: 'red',
  MODERATOR: 'orange',
  COMMUNITY_MANAGER: 'blue',
  BUSINESS: 'purple',
  STAFF: 'cyan',
  DORM_MANAGER: 'green',
};

/** Atanabilir roller (API'deki ASSIGNABLE_ROLES ile aynı) */
export const ASSIGNABLE_ROLES: Role[] = [
  Role.STUDENT,
  Role.STAFF,
  Role.COMMUNITY_MANAGER,
  Role.BUSINESS,
  Role.DORM_MANAGER,
  Role.MODERATOR,
  Role.ADMIN,
];

export const CLASS_YEAR_LABELS: Record<string, string> = {
  PREP: 'Hazırlık',
  YEAR_1: '1. sınıf',
  YEAR_2: '2. sınıf',
  YEAR_3: '3. sınıf',
  YEAR_4: '4. sınıf',
  YEAR_5: '5. sınıf',
  YEAR_6: '6. sınıf',
  MASTERS: 'Yüksek lisans',
  PHD: 'Doktora',
};

export const formatDate = (iso: string | null | undefined) => (iso ? formatDateTimeTr(iso) : '—');
