import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';
import type { CommunityCategory } from '../../../generated/prisma/enums.js';
import { COMMUNITY_CATEGORIES } from './community.dto.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ListCommunitiesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Ad veya açıklamada ara' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;

  @ApiPropertyOptional({ enum: COMMUNITY_CATEGORIES, enumName: 'CommunityCategory' })
  @IsOptional()
  @IsIn(COMMUNITY_CATEGORIES)
  category?: CommunityCategory;

  @ApiPropertyOptional({ description: 'Yalnızca takip ettiklerim (giriş gerekir)' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  following?: boolean;
}
