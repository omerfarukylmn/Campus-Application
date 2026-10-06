import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import type { Prisma } from '../../../generated/prisma/client.js';

export const userAdminInclude = {
  roles: true,
  profile: { include: { department: true } },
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

  @ApiProperty()
  isEmailVerified: boolean;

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
    isEmailVerified: user.isEmailVerified,
    departmentName: user.profile?.department?.name ?? null,
    classYear: user.profile?.classYear ?? null,
    suspendedAt: user.suspendedAt?.toISOString() ?? null,
    suspendReason: user.suspendReason,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}
