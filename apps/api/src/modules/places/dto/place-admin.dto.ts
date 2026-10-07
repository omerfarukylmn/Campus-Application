import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { PLACE_CATEGORIES, PLACE_RULES, type PlaceCategory } from '@kampus/shared';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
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
import { PaginationQueryDto } from '../../../common/index.js';
import type { Place } from '../../../generated/prisma/client.js';
import { toPlaceSummaryDto } from './place.dto.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

export class AdminListPlacesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Ad veya tarifte ara' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;

  @ApiPropertyOptional({ enum: PLACE_CATEGORIES, enumName: 'PlaceCategory' })
  @IsOptional()
  @IsIn(PLACE_CATEGORIES)
  category?: PlaceCategory;

  @ApiPropertyOptional({ description: 'true: yalnızca aktifler, false: yalnızca pasifler' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  active?: boolean;
}

export class CreatePlaceDto {
  @ApiProperty({ minLength: PLACE_RULES.NAME_MIN, maxLength: PLACE_RULES.NAME_MAX })
  @Transform(trim)
  @IsString()
  @Length(PLACE_RULES.NAME_MIN, PLACE_RULES.NAME_MAX)
  name: string;

  @ApiProperty({ enum: PLACE_CATEGORIES, enumName: 'PlaceCategory' })
  @IsIn(PLACE_CATEGORIES)
  category: PlaceCategory;

  @ApiProperty({ example: 38.6772 })
  @IsLatitude()
  lat: number;

  @ApiProperty({ example: 39.1981 })
  @IsLongitude()
  lng: number;

  @ApiPropertyOptional({ maxLength: PLACE_RULES.DESCRIPTION_MAX })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(PLACE_RULES.DESCRIPTION_MAX)
  description?: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: PLACE_RULES.LOCATION_HINT_MAX })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Transform(trim)
  @IsString()
  @MaxLength(PLACE_RULES.LOCATION_HINT_MAX)
  locationHint?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: PLACE_RULES.HOURS_MAX })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Transform(trim)
  @IsString()
  @MaxLength(PLACE_RULES.HOURS_MAX)
  openingHours?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '(0424) 237 00 00' })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Transform(trim)
  @Matches(/^[0-9 +()-]{7,30}$/, { message: 'Telefon numarası geçersiz' })
  phone?: string | null;

  @ApiPropertyOptional({ type: [String], maxItems: PLACE_RULES.PHOTOS_MAX })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(PLACE_RULES.PHOTOS_MAX)
  @IsUrl({ require_protocol: true, protocols: ['https'] }, { each: true })
  photos?: string[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdatePlaceDto extends PartialType(CreatePlaceDto) {}

export class PlaceAdminDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ enum: PLACE_CATEGORIES, enumName: 'PlaceCategory' })
  category: PlaceCategory;

  @ApiProperty()
  lat: number;

  @ApiProperty()
  lng: number;

  @ApiProperty({ type: String, nullable: true })
  locationHint: string | null;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: String, nullable: true })
  openingHours: string | null;

  @ApiProperty({ type: String, nullable: true })
  phone: string | null;

  @ApiProperty({ type: [String] })
  photos: string[];

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ description: 'Kaç turda durak' })
  tourCount: number;

  @ApiProperty()
  updatedAt: string;
}

export const placeAdminInclude = {
  _count: { select: { tourStops: { where: { tour: { deletedAt: null } } } } },
} as const;

export const toPlaceAdminDto = (
  place: Place & { _count: { tourStops: number } },
): PlaceAdminDto => ({
  ...toPlaceSummaryDto(place),
  description: place.description,
  openingHours: place.openingHours,
  phone: place.phone,
  photos: place.photos,
  isActive: place.isActive,
  tourCount: place._count.tourStops,
  updatedAt: place.updatedAt.toISOString(),
});
