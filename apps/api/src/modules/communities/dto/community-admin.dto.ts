import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { CommunityCategory } from '../../../generated/prisma/enums.js';
import { COMMUNITY_CATEGORIES } from './community.dto.js';

export const communityAdminInclude = {
  _count: { select: { followers: true, events: { where: { deletedAt: null } } } },
  managers: { include: { user: { select: { id: true, fullName: true, email: true } } } },
} satisfies Prisma.CommunityInclude;

export type CommunityAdminRecord = Prisma.CommunityGetPayload<{
  include: typeof communityAdminInclude;
}>;

export class CommunityManagerDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  email: string;
}

export class CommunityAdminDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ enum: COMMUNITY_CATEGORIES, enumName: 'CommunityCategory' })
  category: CommunityCategory;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: Number, nullable: true })
  foundedYear: number | null;

  @ApiProperty({ type: String, nullable: true })
  logoUrl: string | null;

  @ApiProperty({ type: String, nullable: true })
  instagram: string | null;

  @ApiProperty({ type: String, nullable: true })
  contactEmail: string | null;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  followerCount: number;

  @ApiProperty()
  eventCount: number;

  @ApiProperty({ type: CommunityManagerDto, isArray: true })
  managers: CommunityManagerDto[];

  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}

export function toCommunityAdminDto(community: CommunityAdminRecord): CommunityAdminDto {
  return {
    id: community.id,
    name: community.name,
    category: community.category,
    description: community.description,
    foundedYear: community.foundedYear,
    logoUrl: community.logoUrl,
    instagram: community.instagram,
    contactEmail: community.contactEmail,
    isActive: community.isActive,
    followerCount: community._count.followers,
    eventCount: community._count.events,
    managers: community.managers.map((m) => m.user),
    createdAt: community.createdAt.toISOString(),
  };
}

export class CreateCommunityDto {
  @ApiProperty({ example: 'IEEE Fırat', minLength: 2, maxLength: 80 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 80)
  name: string;

  @ApiProperty({ enum: COMMUNITY_CATEGORIES, enumName: 'CommunityCategory' })
  @IsIn(COMMUNITY_CATEGORIES)
  category: CommunityCategory;

  @ApiProperty({ minLength: 20, maxLength: 1000 })
  @IsString()
  @Length(20, 1000)
  description: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'ieeefirat' })
  @IsOptional()
  @Matches(/^[a-zA-Z0-9._]{1,30}$/, {
    message: 'Instagram kullanıcı adı geçersiz (@ olmadan yazın)',
  })
  instagram?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'ieee@firat.edu.tr' })
  @IsOptional()
  @IsEmail({}, { message: 'E-posta adresi geçersiz' })
  contactEmail?: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true, example: 2009 })
  @IsOptional()
  @IsInt()
  @Min(1975)
  @Max(2100)
  foundedYear?: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsUrl({ require_protocol: true, protocols: ['https'] })
  logoUrl?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateCommunityDto extends PartialType(CreateCommunityDto) {}

export class SetCommunityManagersDto {
  @ApiProperty({ type: String, isArray: true, format: 'uuid', maxItems: 10 })
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(10)
  @IsUUID('all', { each: true })
  userIds: string[];
}

export class AdminListCommunitiesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(60)
  search?: string;
}
