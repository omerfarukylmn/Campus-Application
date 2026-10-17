import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import type { Prisma } from '../../../generated/prisma/client.js';

export const userAdminInclude = {
  roles: true,
  profile: { include: { department: true } },
  managedCommunities: {
    where: { community: { deletedAt: null } },
    select: { community: { select: { name: true } } },
  },
  ownedBusinesses: {
    where: { business: { deletedAt: null } },
    select: { business: { select: { name: true } } },
  },
  managedDorms: {
    where: { dorm: { deletedAt: null } },
    select: { dorm: { select: { name: true } } },
  },
} satisfies Prisma.UserInclude;
export type UserAdminRecord = Prisma.UserGetPayload<{ include: typeof userAdminInclude }>;

/** Panelde listelenen kullanıcı */
export class UserAdminDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'ayse.yilmaz@firat.edu.tr' })
  email: string;

  @ApiProperty({ example: 'Ayşe Yılmaz' })
  fullName: string;

  @ApiProperty({ enum: Role, isArray: true, enumName: 'Role' })
  roles: Role[];

  /** Görevler (rol değil): "IEEE Fırat · topluluk yöneticisi" */
  @ApiProperty({ type: [String], example: ['IEEE Fırat · topluluk yöneticisi'] })
  duties: string[];

  @ApiProperty()
  isEmailVerified: boolean;

  @ApiPropertyOptional({ nullable: true, type: String, description: 'Profil fotoğrafı' })
  avatarUrl: string | null;

  @ApiPropertyOptional({ example: 'Bilgisayar Mühendisliği', nullable: true, type: String })
  departmentName: string | null;

  @ApiPropertyOptional({ example: 'YEAR_3', nullable: true, type: String })
  classYear: string | null;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  suspendedAt: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  suspendReason: string | null;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  lastLoginAt: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}

export function toUserAdminDto(user: UserAdminRecord): UserAdminDto {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    roles: user.roles.map((r) => r.role as Role),
    duties: [
      ...user.managedCommunities.map((m) => `${m.community.name} · topluluk yöneticisi`),
      ...user.ownedBusinesses.map((o) => `${o.business.name} · işletme sahibi`),
      ...user.managedDorms.map((m) => `${m.dorm.name} · yurt yetkilisi`),
    ],
    isEmailVerified: user.isEmailVerified,
    avatarUrl: user.profile?.avatarUrl ?? null,
    departmentName: user.profile?.department?.name ?? null,
    classYear: user.profile?.classYear ?? null,
    suspendedAt: user.suspendedAt?.toISOString() ?? null,
    suspendReason: user.suspendReason,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}
