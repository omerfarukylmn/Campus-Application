import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PLACE_CATEGORIES, type PlaceCategory } from '@kampus/shared';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import type { Place } from '../../../generated/prisma/client.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ListPlacesQueryDto {
  @ApiPropertyOptional({ enum: PLACE_CATEGORIES, enumName: 'PlaceCategory' })
  @IsOptional()
  @IsIn(PLACE_CATEGORIES)
  category?: PlaceCategory;

  @ApiPropertyOptional({ description: 'Adında veya tarifinde ara (Türkçe harf duyarsız)' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;
}

/** Haritadaki işaret */
export class PlaceSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Merkez Yemekhane' })
  name: string;

  @ApiProperty({ enum: PLACE_CATEGORIES, enumName: 'PlaceCategory' })
  category: PlaceCategory;

  @ApiProperty({ example: 38.6772 })
  lat: number;

  @ApiProperty({ example: 39.1981 })
  lng: number;

  @ApiProperty({ type: String, nullable: true, example: 'Rektörlüğün arkası' })
  locationHint: string | null;
}

export class PlaceTourDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'İlk gün turu' })
  title: string;
}

/** Mekana dokununca açılan alt sayfa */
export class PlaceDto extends PlaceSummaryDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: String, nullable: true, example: '11:30–14:00, 16:30–19:00 · Hafta içi' })
  openingHours: string | null;

  @ApiProperty({ type: String, nullable: true, example: '(0424) 237 00 00' })
  phone: string | null;

  @ApiProperty({ type: [String] })
  photos: string[];

  @ApiProperty({ type: [PlaceTourDto], description: 'Bu mekandan geçen yayındaki turlar' })
  tours: PlaceTourDto[];
}

export const toPlaceSummaryDto = (place: Place): PlaceSummaryDto => ({
  id: place.id,
  name: place.name,
  category: place.category,
  lat: place.lat,
  lng: place.lng,
  locationHint: place.locationHint,
});

export const toPlaceDto = (place: Place, tours: PlaceTourDto[]): PlaceDto => ({
  ...toPlaceSummaryDto(place),
  description: place.description,
  openingHours: place.openingHours,
  phone: place.phone,
  photos: place.photos,
  tours,
});
