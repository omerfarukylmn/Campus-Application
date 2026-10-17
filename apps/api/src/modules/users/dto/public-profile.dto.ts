import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CLASS_YEARS, INTERESTS, Role } from '@kampus/shared';
import type { Prisma } from '../../../generated/prisma/client.js';

const visibleComment = { deletedAt: null, hiddenAt: null } satisfies Prisma.CommentWhereInput;

export const publicProfileInclude = {
  roles: true,
  profile: { include: { department: { select: { name: true } } } },
  _count: {
    select: {
      comments: { where: visibleComment },
      managedCommunities: { where: { community: { deletedAt: null } } },
      ownedBusinesses: { where: { business: { deletedAt: null } } },
      managedDorms: { where: { dorm: { deletedAt: null } } },
    },
  },
} satisfies Prisma.UserInclude;
export type PublicProfileRecord = Prisma.UserGetPayload<{ include: typeof publicProfileInclude }>;

export class PublicDutiesDto {
  @ApiProperty({ example: 1 })
  communities: number;

  @ApiProperty({ example: 0 })
  businesses: number;

  @ApiProperty({ example: 0 })
  dorms: number;
}

/**
 * Başka bir kullanıcının profil sayfası (yorumlarda ada dokununca açılır). E-posta, son giriş ve
 * hesap durumu gibi kişisel bilgiler yoktur.
 */
export class PublicProfileDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Ayşe Yılmaz' })
  fullName: string;

  @ApiProperty({
    enum: Role,
    isArray: true,
    enumName: 'Role',
    description: 'Öğrenci dışındaki roller (rozet olarak gösterilir)',
  })
  roles: Role[];

  @ApiProperty({ type: PublicDutiesDto })
  duties: PublicDutiesDto;

  @ApiPropertyOptional({ nullable: true, type: String, example: 'Bilgisayar Mühendisliği' })
  departmentName: string | null;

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

  @ApiProperty({ example: 12, description: 'Yayındaki yorum sayısı' })
  commentCount: number;

  @ApiProperty({ description: 'İzleyenin kendi profili mi' })
  mine: boolean;
}

export function toPublicProfileDto(user: PublicProfileRecord, viewerId: string): PublicProfileDto {
  return {
    id: user.id,
    fullName: user.fullName,
    roles: user.roles.map((r) => r.role as Role).filter((role) => role !== Role.STUDENT),
    duties: {
      communities: user._count.managedCommunities,
      businesses: user._count.ownedBusinesses,
      dorms: user._count.managedDorms,
    },
    departmentName: user.profile?.department?.name ?? null,
    classYear: user.profile?.classYear ?? null,
    interests: user.profile?.interests ?? [],
    avatarUrl: user.profile?.avatarUrl ?? null,
    coverUrl: user.profile?.coverUrl ?? null,
    memberSince: user.createdAt.toISOString(),
    commentCount: user._count.comments,
    mine: user.id === viewerId,
  };
}
