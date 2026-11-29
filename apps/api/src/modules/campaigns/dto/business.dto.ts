import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BUSINESS_CATEGORIES, type BusinessCategory, CAMPAIGN_RULES } from '@kampus/shared';
import { Transform } from 'class-transformer';
import {
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import type { Business } from '../../../generated/prisma/client.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class BusinessSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Kahve Durağı' })
  name: string;

  @ApiProperty({ enum: BUSINESS_CATEGORIES, enumName: 'BusinessCategory' })
  category: BusinessCategory;

  @ApiProperty({ type: String, nullable: true })
  logoUrl: string | null;

  @ApiProperty({ example: 'Çarşı, Elazığ' })
  address: string;
}

export class BusinessDto extends BusinessSummaryDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: Number, nullable: true, example: 38.6748 })
  lat: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 39.2225 })
  lng: number | null;

  @ApiProperty({ type: String, nullable: true, example: '0424 000 00 00' })
  phone: string | null;

  @ApiProperty({ type: String, nullable: true, example: '09:00–23:00' })
  openingHours: string | null;

  @ApiProperty({ description: 'Giriş yapan kullanıcı bu işletmeyi yönetebilir mi' })
  canManage: boolean;
}

/** İşletme sahibinin düzenleyebildiği bilgiler (ad ve tür panelden değişir) */
export class UpdateBusinessInfoDto {
  @ApiPropertyOptional({ maxLength: CAMPAIGN_RULES.BUSINESS_DESCRIPTION_MAX })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(CAMPAIGN_RULES.BUSINESS_DESCRIPTION_MAX)
  description?: string;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(3, 160)
  address?: string;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsLatitude()
  lat?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsLongitude()
  lng?: number | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '0424 000 00 00' })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Transform(trim)
  @Matches(/^[0-9 +()-]{7,20}$/, { message: 'Telefon numarası geçersiz' })
  phone?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '09:00–23:00' })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Transform(trim)
  @IsString()
  @MaxLength(40)
  openingHours?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUrl({ require_protocol: true, protocols: ['https'] })
  logoUrl?: string | null;
}

export function toBusinessSummaryDto(business: Business): BusinessSummaryDto {
  return {
    id: business.id,
    name: business.name,
    category: business.category,
    logoUrl: business.logoUrl,
    address: business.address,
  };
}

export function toBusinessDto(business: Business, canManage: boolean): BusinessDto {
  return {
    ...toBusinessSummaryDto(business),
    description: business.description,
    lat: business.lat,
    lng: business.lng,
    phone: business.phone,
    openingHours: business.openingHours,
    canManage,
  };
}
