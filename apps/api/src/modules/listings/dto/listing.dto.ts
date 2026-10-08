import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CONTACT_METHODS,
  type ContactMethod,
  ITEM_CONDITIONS,
  type ItemCondition,
  LISTING_KINDS,
  LISTING_STATUSES,
  type ListingKind,
  type ListingStatus,
  LOST_TYPES,
  type LostType,
  ROOMMATE_GENDERS,
  type RoommateGender,
} from '@kampus/shared';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

export class ListListingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: LISTING_KINDS, enumName: 'ListingKind' })
  @IsOptional()
  @IsIn(LISTING_KINDS)
  kind?: ListingKind;

  @ApiPropertyOptional({ description: 'Başlık, açıklama veya konumda ara' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;

  @ApiPropertyOptional({ description: 'Yalnızca kaydettiklerim (giriş gerekir)' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  saved?: boolean;
}

export const MINE_STATES = ['active', 'closed'] as const;
export type MineState = (typeof MINE_STATES)[number];

export class MyListingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: MINE_STATES,
    default: 'active',
    description: 'active: yayında · closed: kapanan, süresi dolan, kaldırılan',
  })
  @IsOptional()
  @IsIn(MINE_STATES)
  state?: MineState;
}

/** Listedeki ilan kartı */
export class ListingSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: LISTING_KINDS, enumName: 'ListingKind' })
  kind: ListingKind;

  @ApiProperty({ example: 'Çalışma masası ve sandalye' })
  title: string;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Kuruş. Eşyada fiyat (0: ücretsiz), ev arkadaşında aylık kira payı',
  })
  priceKurus: number | null;

  @ApiProperty({ enum: ITEM_CONDITIONS, enumName: 'ItemCondition', nullable: true })
  condition: ItemCondition | null;

  @ApiProperty({ enum: LOST_TYPES, enumName: 'LostType', nullable: true })
  lostType: LostType | null;

  @ApiProperty({ enum: ROOMMATE_GENDERS, enumName: 'RoommateGender', nullable: true })
  roommateGender: RoommateGender | null;

  @ApiProperty({ example: 'Üniversite Mah.' })
  location: string;

  @ApiProperty({ type: String, nullable: true })
  coverUrl: string | null;

  @ApiProperty({ format: 'date-time' })
  publishedAt: string;

  @ApiProperty({ description: 'Giriş yapan kişi kaydetmiş mi' })
  saved: boolean;
}

export class ListingOwnerDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Elif Şahin' })
  fullName: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Bilgisayar Mühendisliği' })
  department: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'packages/shared → CLASS_YEARS' })
  classYear: string | null;

  @ApiProperty({ description: 'Yayındaki ilan sayısı' })
  activeListingCount: number;
}

export class ListingContactDto {
  @ApiProperty({ enum: CONTACT_METHODS, enumName: 'ContactMethod' })
  method: ContactMethod;

  @ApiProperty({ type: String, nullable: true, example: '05324182764' })
  phone: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'elif.sahin@firat.edu.tr' })
  email: string | null;
}

/** İlan ayrıntısı */
export class ListingDto extends ListingSummaryDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: String, isArray: true })
  photos: string[];

  @ApiProperty()
  viewCount: number;

  @ApiProperty({ enum: LISTING_STATUSES, enumName: 'ListingStatus' })
  status: ListingStatus;

  @ApiProperty({ format: 'date-time' })
  expiresAt: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  closedAt: string | null;

  @ApiProperty({ type: ListingOwnerDto })
  owner: ListingOwnerDto;

  @ApiProperty({
    type: ListingContactDto,
    nullable: true,
    description: 'Yalnızca giriş yapanlara; misafirde boş',
  })
  contact: ListingContactDto | null;

  @ApiProperty({ description: 'Giriş yapan kişinin kendi ilanı' })
  isMine: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Kaldırıldıysa gerekçe (yalnızca sahibine)',
  })
  hiddenReason: string | null;
}

/** İlanlarım satırı */
export class MyListingDto extends ListingSummaryDto {
  @ApiProperty({ enum: LISTING_STATUSES, enumName: 'ListingStatus' })
  status: ListingStatus;

  @ApiProperty()
  viewCount: number;

  @ApiProperty({ format: 'date-time' })
  expiresAt: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  closedAt: string | null;

  @ApiProperty({ type: String, nullable: true })
  hiddenReason: string | null;
}

export class ListingSavedDto {
  @ApiProperty()
  saved: boolean;
}

export class ListingInterestDto {
  @ApiProperty({ description: 'İlan sahibine bu sefer bildirim gitti mi (kişi başına bir kez)' })
  notified: boolean;
}
