import { ApiProperty } from '@nestjs/swagger';
import type { AuthUser } from '../../../common/index.js';
import type { Community, Prisma } from '../../../generated/prisma/client.js';
import { CommunityCategory } from '../../../generated/prisma/enums.js';
import { Role } from '@kampus/shared';

export const COMMUNITY_CATEGORIES = Object.values(CommunityCategory);

/** Hiçbir kayıtla eşleşmeyen kimlik: giriş yapılmadıysa "takip ediyor mu" sorgusu boş döner */
const NOBODY = '00000000-0000-0000-0000-000000000000';

/** Takipçi sayısı + izleyenin takip/yönetici durumu */
export function communityInclude(viewerId?: string) {
  const mine = { where: { userId: viewerId ?? NOBODY }, select: { userId: true } };
  return {
    _count: { select: { followers: true } },
    followers: mine,
    managers: mine,
  } satisfies Prisma.CommunityInclude;
}

export type CommunityRecord = Prisma.CommunityGetPayload<{
  include: ReturnType<typeof communityInclude>;
}>;

export class CommunitySummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'IEEE Fırat' })
  name: string;

  @ApiProperty({ enum: COMMUNITY_CATEGORIES, enumName: 'CommunityCategory' })
  category: CommunityCategory;

  @ApiProperty({ type: String, nullable: true })
  logoUrl: string | null;

  @ApiProperty({ example: 640 })
  followerCount: number;

  @ApiProperty({ description: 'Giriş yapan kullanıcı takip ediyor mu' })
  following: boolean;

  @ApiProperty({
    description: 'Giriş yapan kullanıcı bu topluluğu yönetebilir mi (yönetici veya admin)',
  })
  canManage: boolean;
}

export class CommunityDto extends CommunitySummaryDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: Number, nullable: true, example: 2009 })
  foundedYear: number | null;

  @ApiProperty({ type: String, nullable: true, example: 'ieeefirat' })
  instagram: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'ieee@firat.edu.tr' })
  contactEmail: string | null;

  @ApiProperty({ example: 2 })
  upcomingEventCount: number;

  @ApiProperty({ example: 18 })
  pastEventCount: number;
}

export class FollowDto {
  @ApiProperty()
  following: boolean;

  @ApiProperty({ example: 641 })
  followerCount: number;
}

const isAdmin = (viewer?: AuthUser) => !!viewer?.roles.includes(Role.ADMIN);

export function toCommunitySummaryDto(
  community: CommunityRecord,
  viewer?: AuthUser,
): CommunitySummaryDto {
  return {
    id: community.id,
    name: community.name,
    category: community.category,
    logoUrl: community.logoUrl,
    followerCount: community._count.followers,
    following: community.followers.length > 0,
    canManage: community.managers.length > 0 || isAdmin(viewer),
  };
}

export function toCommunityDto(
  community: CommunityRecord,
  viewer: AuthUser | undefined,
  counts: { upcoming: number; past: number },
): CommunityDto {
  return {
    ...toCommunitySummaryDto(community, viewer),
    description: community.description,
    foundedYear: community.foundedYear,
    instagram: community.instagram,
    contactEmail: community.contactEmail,
    upcomingEventCount: counts.upcoming,
    pastEventCount: counts.past,
  };
}

export type { Community };
