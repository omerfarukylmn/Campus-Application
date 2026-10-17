import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CLASS_YEARS, INTERESTS, Role } from '@kampus/shared';
import type { Prisma } from '../../../generated/prisma/client.js';
import { DepartmentDto, toDepartmentDto } from './department.dto.js';

export const profileInclude = {
  roles: true,
  profile: { include: { department: true } },
  _count: {
    select: {
      managedCommunities: { where: { community: { deletedAt: null } } },
      ownedBusinesses: { where: { business: { deletedAt: null } } },
      managedDorms: { where: { dorm: { deletedAt: null } } },
    },
  },
} satisfies Prisma.UserInclude;
export type ProfileRecord = Prisma.UserGetPayload<{ include: typeof profileInclude }>;

/**
 * Görevler: kişinin yönettiği kayıt sayıları. Topluluk, işletme ve yurt yöneticiliği rol değil
 * görevdir; uygulama "Yönettiğim topluluklar" gibi bölümleri bu sayılara göre gösterir.
 */
export class UserDutiesDto {
  @ApiProperty({ example: 1 })
  communities: number;

  @ApiProperty({ example: 0 })
  businesses: number;

  @ApiProperty({ example: 0 })
  dorms: number;
}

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

  @ApiProperty({ type: UserDutiesDto })
  duties: UserDutiesDto;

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
    duties: {
      communities: user._count.managedCommunities,
      businesses: user._count.ownedBusinesses,
      dorms: user._count.managedDorms,
    },
    department: profile?.department ? toDepartmentDto(profile.department) : null,
    classYear: profile?.classYear ?? null,
    interests: profile?.interests ?? [],
    avatarUrl: profile?.avatarUrl ?? null,
    coverUrl: profile?.coverUrl ?? null,
    memberSince: user.createdAt.toISOString(),
    passwordChangedAt: user.passwordChangedAt?.toISOString() ?? null,
  };
}
