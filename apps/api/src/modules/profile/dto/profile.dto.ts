import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CLASS_YEARS, INTERESTS, Role } from '@kampus/shared';
import type { Prisma } from '../../../generated/prisma/client.js';
import { DepartmentDto, toDepartmentDto } from './department.dto.js';

export const profileInclude = {
  roles: true,
  profile: { include: { department: true } },
} satisfies Prisma.UserInclude;
export type ProfileRecord = Prisma.UserGetPayload<{ include: typeof profileInclude }>;

/** Giriş yapmış kullanıcının kendi profili */
export class ProfileDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'ayse.yilmaz@firat.edu.tr' })
  email: string;

  @ApiProperty({ example: 'Ayşe Yılmaz' })
  fullName: string;

  @ApiProperty({ enum: Role, isArray: true, enumName: 'Role' })
  roles: Role[];

  @ApiPropertyOptional({ type: DepartmentDto, nullable: true })
  department: DepartmentDto | null;

  @ApiPropertyOptional({ enum: CLASS_YEARS, nullable: true, type: String })
  classYear: string | null;

  @ApiProperty({ enum: INTERESTS, isArray: true })
  interests: string[];

  @ApiPropertyOptional({ nullable: true, type: String })
  avatarUrl: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  coverUrl: string | null;

  @ApiProperty({ format: 'date-time' })
  memberSince: string;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  passwordChangedAt: string | null;
}

export function toProfileDto(user: ProfileRecord): ProfileDto {
  const profile = user.profile;
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    roles: user.roles.map((r) => r.role as Role),
    department: profile?.department ? toDepartmentDto(profile.department) : null,
    classYear: profile?.classYear ?? null,
    interests: profile?.interests ?? [],
    avatarUrl: profile?.avatarUrl ?? null,
    coverUrl: profile?.coverUrl ?? null,
    memberSince: user.createdAt.toISOString(),
    passwordChangedAt: user.passwordChangedAt?.toISOString() ?? null,
  };
}
