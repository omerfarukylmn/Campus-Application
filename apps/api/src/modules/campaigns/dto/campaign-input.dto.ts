import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { BUSINESS_CATEGORIES, type BusinessCategory, CAMPAIGN_RULES } from '@kampus/shared';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';
import type { ApprovalStatus } from '../../../generated/prisma/enums.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const upper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLocaleUpperCase('tr-TR') : value;

export class ListCampaignsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: BUSINESS_CATEGORIES, enumName: 'BusinessCategory' })
  @IsOptional()
  @IsIn(BUSINESS_CATEGORIES)
  category?: BusinessCategory;

  @ApiPropertyOptional({ format: 'uuid', description: 'Yalnızca bu işletmenin kampanyaları' })
  @IsOptional()
  @IsUUID()
  businessId?: string;
}

export class ManagedCampaignsQueryDto extends PaginationQueryDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  businessId: string;
}

const STATUSES = ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED'] as const;

export class AdminListCampaignsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: STATUSES, enumName: 'ApprovalStatus' })
  @IsOptional()
  @IsIn(STATUSES)
  status?: ApprovalStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  businessId?: string;

  @ApiPropertyOptional({ description: 'Başlık veya işletme adında ara' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;
}

export class CreateCampaignDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  businessId: string;

  @ApiProperty({ minLength: CAMPAIGN_RULES.TITLE_MIN, maxLength: CAMPAIGN_RULES.TITLE_MAX })
  @Transform(trim)
  @IsString()
  @Length(CAMPAIGN_RULES.TITLE_MIN, CAMPAIGN_RULES.TITLE_MAX)
  title: string;

  @ApiProperty({ maxLength: CAMPAIGN_RULES.DISCOUNT_MAX, example: '%20' })
  @Transform(trim)
  @IsString()
  @Length(1, CAMPAIGN_RULES.DISCOUNT_MAX)
  discountLabel: string;

  @ApiPropertyOptional({ maxLength: CAMPAIGN_RULES.DESCRIPTION_MAX })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(CAMPAIGN_RULES.DESCRIPTION_MAX)
  description?: string;

  @ApiPropertyOptional({ type: [String], maxItems: CAMPAIGN_RULES.CONDITIONS_MAX })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value)
      ? value.map((c: unknown) => (typeof c === 'string' ? c.trim() : c)).filter((c) => c !== '')
      : value,
  )
  @IsArray()
  @ArrayMaxSize(CAMPAIGN_RULES.CONDITIONS_MAX)
  @IsString({ each: true })
  @MinLength(3, { each: true })
  @MaxLength(CAMPAIGN_RULES.CONDITION_MAX, { each: true })
  conditions?: string[];

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'FIRAT20',
    description: 'Büyük harf, rakam ve tire (4–16); boşsa öğrenci kimliği yeterli',
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Transform(upper)
  @Matches(new RegExp(CAMPAIGN_RULES.CODE_PATTERN), {
    message: 'Kod 4–16 karakter; yalnızca harf, rakam ve tire',
  })
  code?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUrl({ require_protocol: true, protocols: ['https'] })
  coverUrl?: string | null;

  @ApiProperty({ format: 'date-time' })
  @IsDateString()
  startsAt: string;

  @ApiProperty({ format: 'date-time' })
  @IsDateString()
  endsAt: string;

  @ApiPropertyOptional({ default: false, description: 'true: kaydedip hemen onaya gönder' })
  @IsOptional()
  @IsBoolean()
  submit?: boolean;
}

export class UpdateCampaignDto extends PartialType(
  OmitType(CreateCampaignDto, ['businessId', 'submit'] as const),
) {}

export class CampaignReasonDto {
  @ApiProperty({ minLength: 10, maxLength: 500 })
  @Transform(trim)
  @IsString()
  @Length(10, 500)
  reason: string;
}
