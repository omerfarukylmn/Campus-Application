import {
  ApiProperty,
  ApiPropertyOptional,
  IntersectionType,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { BUSINESS_CATEGORIES, type BusinessCategory, CAMPAIGN_RULES } from '@kampus/shared';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { BusinessDto, toBusinessDto, UpdateBusinessInfoDto } from './business.dto.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export const businessAdminInclude = {
  owners: { include: { user: { select: { id: true, fullName: true, email: true } } } },
  _count: { select: { campaigns: { where: { deletedAt: null } } } },
} satisfies Prisma.BusinessInclude;

export type BusinessAdminRecord = Prisma.BusinessGetPayload<{
  include: typeof businessAdminInclude;
}>;

export class BusinessOwnerDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  email: string;
}

export class BusinessAdminDto extends BusinessDto {
  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ type: [BusinessOwnerDto] })
  owners: BusinessOwnerDto[];

  @ApiProperty({ description: 'Bütün kampanyaları (silinenler hariç)' })
  campaignCount: number;
}

export class AdminListBusinessesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Ad veya adreste ara' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;
}

/** Adı, türü ve etkinliği yalnızca panel değiştirir */
class BusinessIdentityDto {
  @ApiProperty({ maxLength: CAMPAIGN_RULES.BUSINESS_NAME_MAX })
  @Transform(trim)
  @IsString()
  @Length(2, CAMPAIGN_RULES.BUSINESS_NAME_MAX)
  name: string;

  @ApiProperty({ enum: BUSINESS_CATEGORIES, enumName: 'BusinessCategory' })
  @IsIn(BUSINESS_CATEGORIES)
  category: BusinessCategory;

  @ApiProperty({ maxLength: 160 })
  @Transform(trim)
  @IsString()
  @Length(3, 160)
  address: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateBusinessDto extends IntersectionType(
  BusinessIdentityDto,
  OmitType(UpdateBusinessInfoDto, ['address'] as const),
) {}

export class UpdateBusinessDto extends PartialType(CreateBusinessDto) {}

export class SetBusinessOwnersDto {
  @ApiProperty({ type: String, isArray: true, format: 'uuid', maxItems: 5 })
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(5)
  @IsUUID('all', { each: true })
  userIds: string[];
}

export function toBusinessAdminDto(row: BusinessAdminRecord): BusinessAdminDto {
  return {
    ...toBusinessDto(row, true),
    isActive: row.isActive,
    owners: row.owners.map((o) => o.user),
    campaignCount: row._count.campaigns,
  };
}
