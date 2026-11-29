import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Max,
  Min,
} from 'class-validator';
import type { EventCategory } from '../../../generated/prisma/enums.js';
import { EVENT_CATEGORIES } from './event.dto.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateEventDto {
  @ApiProperty({ format: 'uuid', description: 'Etkinliği açan topluluk' })
  @IsUUID()
  communityId: string;

  @ApiProperty({ example: 'Arduino Atölyesi', minLength: 5, maxLength: 100 })
  @Transform(trim)
  @IsString()
  @Length(5, 100, { message: 'Etkinlik adı 5–100 karakter olmalı' })
  title: string;

  @ApiProperty({ minLength: 20, maxLength: 3000 })
  @IsString()
  @Length(20, 3000, { message: 'Açıklama 20–3000 karakter olmalı' })
  description: string;

  @ApiProperty({ enum: EVENT_CATEGORIES, enumName: 'EventCategory' })
  @IsIn(EVENT_CATEGORIES)
  category: EventCategory;

  @ApiProperty({ format: 'date-time' })
  @IsISO8601({ strict: true })
  startsAt: string;

  @ApiProperty({ format: 'date-time' })
  @IsISO8601({ strict: true })
  endsAt: string;

  @ApiProperty({ example: 'Mühendislik Fak. Amfi 2', minLength: 3, maxLength: 120 })
  @Transform(trim)
  @IsString()
  @Length(3, 120)
  location: string;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'Haritadaki nokta (GET /places); seçilirse "Haritada göster" ve "Yol tarifi" çalışır',
  })
  @IsOptional()
  @IsUUID()
  placeId?: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: 1, maximum: 10000 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  capacity?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true, description: 'Kuruş; boş veya 0 ücretsiz' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  priceKurus?: number | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'POST /media/uploads (purpose: EVENT) ile yüklenen kapak fotoğrafının fileUrl adresi',
  })
  @IsOptional()
  @IsUrl({ require_protocol: true, require_tld: false })
  coverUrl?: string | null;

  @ApiPropertyOptional({ description: 'true: kaydedip onaya gönder; boş: taslak' })
  @IsOptional()
  @IsBoolean()
  submit?: boolean;
}

export class UpdateEventDto extends PartialType(
  OmitType(CreateEventDto, ['communityId'] as const),
) {}

export class ReasonDto {
  @ApiProperty({ minLength: 10, maxLength: 500, example: 'Salon rezervasyon belgesi eksik.' })
  @Transform(trim)
  @IsString()
  @Length(10, 500, { message: 'Gerekçe 10–500 karakter olmalı' })
  reason: string;
}

export class CheckInDto {
  @ApiProperty()
  @IsBoolean()
  checkedIn: boolean;
}
