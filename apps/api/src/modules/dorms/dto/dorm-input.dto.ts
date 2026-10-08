import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  DORM_AMENITIES,
  DORM_GENDERS,
  DORM_RULES,
  DORM_TYPES,
  type DormAmenity,
  type DormGender,
  type DormType,
  KYK_TIERS,
} from '@kampus/shared';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Boş yazı null olur (alanı temizlemek için) */
const trimOrNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;
const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;
const PHONE = /^[0-9 +()-]{7,30}$/;

export class DormRoomInputDto {
  @ApiProperty({ example: '2 kişilik', maxLength: DORM_RULES.ROOM_NAME_MAX })
  @Transform(trim)
  @IsString()
  @Length(1, DORM_RULES.ROOM_NAME_MAX)
  name: string;

  @ApiPropertyOptional({ example: 'Banyolu, çalışma masalı' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(DORM_RULES.ROOM_DESCRIPTION_MAX)
  description?: string;

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: 1, maximum: 12 })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt()
  @Min(1)
  @Max(12)
  capacity?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true, description: 'Aylık (kuruş)' })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt()
  @Min(1)
  @Max(DORM_RULES.PRICE_MAX_KURUS)
  priceKurus?: number | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsBoolean()
  isAvailable?: boolean | null;
}

/**
 * Yurt yetkilisinin değiştirebildiği bilgiler (ad, tür, konum yöneticide). Güncelleme talebi bunun
 * tamamını gönderir; onaylanınca yurda aynen uygulanır.
 */
export class DormEditableDto {
  @ApiPropertyOptional({ maxLength: DORM_RULES.DESCRIPTION_MAX })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(DORM_RULES.DESCRIPTION_MAX)
  description?: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '(0424) 247 52 79' })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, v) => v !== null)
  @Matches(PHONE, { message: 'Telefon numarası geçersiz' })
  phone?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, v) => v !== null)
  @IsEmail()
  email?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, v) => v !== null)
  @IsUrl({ require_protocol: true })
  website?: string | null;

  @ApiPropertyOptional({ enum: DORM_AMENITIES, isArray: true })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(DORM_AMENITIES, { each: true })
  amenities?: DormAmenity[];

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: '10 ay sözleşme · depozito 1 aylık',
  })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(DORM_RULES.PRICE_NOTE_MAX)
  priceNote?: string | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsBoolean()
  hasVacancy?: boolean | null;

  @ApiPropertyOptional({ type: String, isArray: true, description: 'Fotoğraf adresleri (https)' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(DORM_RULES.PHOTOS_MAX)
  @IsUrl({ require_protocol: true, protocols: ['https'] }, { each: true })
  photos?: string[];

  @ApiPropertyOptional({ type: DormRoomInputDto, isArray: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(DORM_RULES.ROOMS_MAX)
  @ValidateNested({ each: true })
  @Type(() => DormRoomInputDto)
  rooms?: DormRoomInputDto[];
}

/** Yurt yetkilisinin güncelleme talebi */
export class SubmitDormRevisionDto extends DormEditableDto {}

export class CreateDormDto extends DormEditableDto {
  @ApiProperty({ minLength: DORM_RULES.NAME_MIN, maxLength: DORM_RULES.NAME_MAX })
  @Transform(trim)
  @IsString()
  @Length(DORM_RULES.NAME_MIN, DORM_RULES.NAME_MAX)
  name: string;

  @ApiProperty({ enum: DORM_TYPES, enumName: 'DormType' })
  @IsIn(DORM_TYPES)
  type: DormType;

  @ApiProperty({ enum: DORM_GENDERS, enumName: 'DormGender' })
  @IsIn(DORM_GENDERS)
  gender: DormGender;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(DORM_RULES.ADDRESS_MAX)
  address?: string | null;

  @ApiProperty({ example: 38.6747 })
  @IsLatitude()
  lat: number;

  @ApiProperty({ example: 39.1847 })
  @IsLongitude()
  lng: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt()
  @Min(1)
  @Max(20000)
  capacity?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true, enum: KYK_TIERS })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsIn(KYK_TIERS)
  kykTier?: number | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'Yurdun web sitesi' })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(120)
  priceSource?: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsUUID()
  placeId?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateDormDto extends PartialType(CreateDormDto) {}

export class AdminListDormsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Ad veya adreste ara' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;

  @ApiPropertyOptional({ enum: DORM_TYPES, enumName: 'DormType' })
  @IsOptional()
  @IsIn(DORM_TYPES)
  type?: DormType;

  @ApiPropertyOptional({ description: 'true: aktifler, false: pasifler' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  active?: boolean;
}

export class SetDormManagersDto {
  @ApiProperty({ type: String, isArray: true, format: 'uuid' })
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(10)
  @IsUUID('all', { each: true })
  userIds: string[];
}

export class KykTierInputDto {
  @ApiProperty({ enum: KYK_TIERS })
  @IsIn(KYK_TIERS)
  tier: number;

  @ApiProperty({ example: 100000, description: 'Aylık (kuruş)' })
  @IsInt()
  @Min(1)
  @Max(DORM_RULES.PRICE_MAX_KURUS)
  priceKurus: number;
}

export class UpdateKykTariffDto {
  @ApiProperty({ example: '2026-2027' })
  @Transform(trim)
  @IsString()
  @Length(4, 20)
  period: string;

  @ApiProperty({ example: 'GSB duyurusu' })
  @Transform(trim)
  @IsString()
  @Length(2, 200)
  source: string;

  @ApiProperty()
  @IsBoolean()
  isOfficial: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  note?: string;

  @ApiProperty({ type: KykTierInputDto, isArray: true, description: 'Tip 1–6, her biri bir kez' })
  @IsArray()
  @ArrayMinSize(KYK_TIERS.length)
  @ArrayMaxSize(KYK_TIERS.length)
  @ValidateNested({ each: true })
  @Type(() => KykTierInputDto)
  tiers: KykTierInputDto[];
}

export class RejectDormRevisionDto {
  @ApiProperty({ minLength: DORM_RULES.REJECT_REASON_MIN, maxLength: DORM_RULES.REJECT_REASON_MAX })
  @Transform(trim)
  @IsString()
  @Length(DORM_RULES.REJECT_REASON_MIN, DORM_RULES.REJECT_REASON_MAX)
  reason: string;
}

export const REVISION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type RevisionStatus = (typeof REVISION_STATUSES)[number];

export class AdminListRevisionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: REVISION_STATUSES, default: 'PENDING' })
  @IsOptional()
  @IsIn(REVISION_STATUSES)
  status?: RevisionStatus;
}
