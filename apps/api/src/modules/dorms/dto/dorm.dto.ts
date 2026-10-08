import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  DORM_GENDERS,
  DORM_PRICE_BANDS,
  DORM_TYPES,
  type DormGender,
  type DormPriceBand,
  type DormType,
} from '@kampus/shared';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

export const DORM_SORTS = ['distance', 'price'] as const;
export type DormSort = (typeof DORM_SORTS)[number];
const PRICE_BANDS = DORM_PRICE_BANDS.map((b) => b.key);

export class ListDormsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: DORM_TYPES, enumName: 'DormType' })
  @IsOptional()
  @IsIn(DORM_TYPES)
  type?: DormType;

  @ApiPropertyOptional({ enum: DORM_GENDERS, enumName: 'DormGender' })
  @IsOptional()
  @IsIn(DORM_GENDERS)
  gender?: DormGender;

  @ApiPropertyOptional({
    enum: PRICE_BANDS,
    enumName: 'DormPriceBand',
    description: 'Aylık fiyat aralığı; fiyatı bilinmeyen yurtlar bu süzgeçte çıkmaz',
  })
  @IsOptional()
  @IsIn(PRICE_BANDS)
  price?: DormPriceBand;

  @ApiPropertyOptional({ description: 'Yalnızca kaydettiklerim (giriş gerekir)' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  saved?: boolean;

  @ApiPropertyOptional({ format: 'uuid', description: 'Haritadaki noktaya bağlı yurt' })
  @IsOptional()
  @IsUUID()
  placeId?: string;

  @ApiPropertyOptional({ description: 'Ad veya adreste ara' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;

  @ApiPropertyOptional({
    enum: DORM_SORTS,
    description: 'distance (varsayılan): kampüse yakın önce · price: ucuz önce',
  })
  @IsOptional()
  @IsIn(DORM_SORTS)
  order?: DormSort;
}

export class DormPriceDto {
  @ApiProperty({ example: 100000, description: 'Aylık en düşük (kuruş)' })
  minKurus: number;

  @ApiProperty({ example: 159000, description: 'Aylık en yüksek (kuruş)' })
  maxKurus: number;
}

export class DormRoomDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: '2 kişilik' })
  name: string;

  @ApiProperty({ example: 'Banyolu, çalışma masalı' })
  description: string;

  @ApiProperty({ type: Number, nullable: true })
  capacity: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Aylık (kuruş); boşsa "Fiyat için arayın"',
  })
  priceKurus: number | null;

  @ApiProperty({ type: Boolean, nullable: true, description: 'Boş yer; boşsa bilinmiyor' })
  isAvailable: boolean | null;
}

export class KykTierPriceDto {
  @ApiProperty({ example: 1, minimum: 1, maximum: 6 })
  tier: number;

  @ApiProperty({ example: 100000 })
  priceKurus: number;
}

export class KykTariffDto {
  @ApiProperty({ example: '2026-2027' })
  period: string;

  @ApiProperty({ example: 'Basında yer alan tarife' })
  source: string;

  @ApiProperty({ description: 'false: resmî olarak kesinleşmedi (uygulamada uyarı görünür)' })
  isOfficial: boolean;

  @ApiProperty()
  note: string;

  @ApiProperty({ type: KykTierPriceDto, isArray: true })
  tiers: KykTierPriceDto[];

  @ApiProperty({ format: 'date-time' })
  updatedAt: string;
}

/** Listedeki yurt kartı */
export class DormSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Sare Ana KYK Kız Öğrenci Yurdu' })
  name: string;

  @ApiProperty({ enum: DORM_TYPES, enumName: 'DormType' })
  type: DormType;

  @ApiProperty({ enum: DORM_GENDERS, enumName: 'DormGender' })
  gender: DormGender;

  @ApiProperty({ type: String, nullable: true })
  address: string | null;

  @ApiProperty({ example: 38.6747 })
  lat: number;

  @ApiProperty({ example: 39.1847 })
  lng: number;

  @ApiProperty({ example: 1100, description: 'Kampüs merkezine kuş uçuşu (metre)' })
  distanceMeters: number;

  @ApiProperty({ type: String, nullable: true })
  coverUrl: string | null;

  @ApiProperty({ type: DormPriceDto, nullable: true, description: 'Boşsa fiyat bilinmiyor' })
  price: DormPriceDto | null;

  @ApiProperty({
    description:
      'Fiyat KYK tarifesinden geliyor ve tarife resmî değilse true (uygulamada "kesinleşmedi" notu)',
  })
  priceUnofficial: boolean;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  pricesUpdatedAt: string | null;

  @ApiProperty({ type: Boolean, nullable: true })
  hasVacancy: boolean | null;

  @ApiProperty({ type: Number, nullable: true })
  rating: number | null;

  @ApiProperty()
  ratingCount: number;

  @ApiProperty({ description: 'Giriş yapan öğrenci kaydetmiş mi' })
  saved: boolean;
}

/** Yurt detayı */
export class DormDto extends DormSummaryDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: String, nullable: true })
  phone: string | null;

  @ApiProperty({ type: String, nullable: true })
  email: string | null;

  @ApiProperty({ type: String, nullable: true })
  website: string | null;

  @ApiProperty({ type: Number, nullable: true })
  capacity: number | null;

  @ApiProperty({ type: String, isArray: true, description: 'packages/shared → DORM_AMENITIES' })
  amenities: string[];

  @ApiProperty({ type: String, isArray: true })
  photos: string[];

  @ApiProperty({ type: Number, nullable: true, description: 'KYK ücret tipi (1–6)' })
  kykTier: number | null;

  @ApiProperty({ type: String, nullable: true })
  priceNote: string | null;

  @ApiProperty({ type: String, nullable: true })
  priceSource: string | null;

  @ApiProperty({ type: DormRoomDto, isArray: true })
  rooms: DormRoomDto[];

  @ApiProperty({ type: KykTariffDto, nullable: true, description: 'KYK yurdunda ücret tarifesi' })
  kykTariff: KykTariffDto | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true, description: 'Haritadaki nokta' })
  placeId: string | null;

  @ApiProperty({ description: 'Giriş yapan kişi bu yurdun yetkilisi (ya da yönetici)' })
  canManage: boolean;
}

export class DormSavedDto {
  @ApiProperty()
  saved: boolean;
}
