import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import {
  CONTACT_METHODS,
  type ContactMethod,
  ITEM_CONDITIONS,
  type ItemCondition,
  LISTING_KINDS,
  LISTING_RULES,
  LISTING_STATUSES,
  type ListingKind,
  type ListingStatus,
  LOST_TYPES,
  type LostType,
  ROOMMATE_GENDERS,
  type RoommateGender,
} from '@kampus/shared';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const trimOrNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

/**
 * Yeni ilan. Türe göre kurallar serviste denetlenir: eşyada fiyat (0 = ücretsiz), durum ve en az bir
 * fotoğraf; ev arkadaşında aylık kira payı ve aranan kişi; kayıp eşyada kayıp/bulundu, fiyat yok.
 */
export class CreateListingDto {
  @ApiProperty({ enum: LISTING_KINDS, enumName: 'ListingKind' })
  @IsIn(LISTING_KINDS)
  kind: ListingKind;

  @ApiProperty({ minLength: LISTING_RULES.TITLE_MIN, maxLength: LISTING_RULES.TITLE_MAX })
  @Transform(trim)
  @IsString()
  @Length(LISTING_RULES.TITLE_MIN, LISTING_RULES.TITLE_MAX)
  title: string;

  @ApiPropertyOptional({ maxLength: LISTING_RULES.DESCRIPTION_MAX })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(LISTING_RULES.DESCRIPTION_MAX)
  description?: string;

  @ApiPropertyOptional({ type: Number, nullable: true, description: 'Kuruş' })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt()
  @Min(0)
  @Max(LISTING_RULES.PRICE_MAX_KURUS)
  priceKurus?: number | null;

  @ApiPropertyOptional({ enum: ITEM_CONDITIONS, enumName: 'ItemCondition', nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsIn(ITEM_CONDITIONS)
  condition?: ItemCondition | null;

  @ApiPropertyOptional({ enum: LOST_TYPES, enumName: 'LostType', nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsIn(LOST_TYPES)
  lostType?: LostType | null;

  @ApiPropertyOptional({ enum: ROOMMATE_GENDERS, enumName: 'RoommateGender', nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsIn(ROOMMATE_GENDERS)
  roommateGender?: RoommateGender | null;

  @ApiProperty({ minLength: LISTING_RULES.LOCATION_MIN, maxLength: LISTING_RULES.LOCATION_MAX })
  @Transform(trim)
  @IsString()
  @Length(LISTING_RULES.LOCATION_MIN, LISTING_RULES.LOCATION_MAX)
  location: string;

  @ApiPropertyOptional({
    type: String,
    isArray: true,
    description: 'POST /media/uploads ile yüklenen fotoğrafların fileUrl adresleri; ilki kapak',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LISTING_RULES.PHOTOS_MAX)
  @IsUrl({ require_protocol: true, require_tld: false }, { each: true })
  photos?: string[];

  @ApiProperty({ enum: CONTACT_METHODS, enumName: 'ContactMethod' })
  @IsIn(CONTACT_METHODS)
  contactMethod: ContactMethod;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: '0532 418 27 64',
    description: 'Telefon ve WhatsApp tercihinde zorunlu (cep telefonu)',
  })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(20)
  contactPhone?: string | null;
}

/** İlanı düzenle (tür değişmez) */
export class UpdateListingDto extends PartialType(OmitType(CreateListingDto, ['kind'] as const)) {}

export class AdminListListingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: LISTING_KINDS, enumName: 'ListingKind' })
  @IsOptional()
  @IsIn(LISTING_KINDS)
  kind?: ListingKind;

  @ApiPropertyOptional({ enum: LISTING_STATUSES, enumName: 'ListingStatus' })
  @IsOptional()
  @IsIn(LISTING_STATUSES)
  status?: ListingStatus;

  @ApiPropertyOptional({ description: 'Başlık, açıklama, konum veya ilan sahibi' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;
}
