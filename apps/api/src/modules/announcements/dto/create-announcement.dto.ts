import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsBoolean,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  ValidateNested,
} from 'class-validator';
import type { AnnouncementCategory } from '../../../generated/prisma/enums.js';
import { ANNOUNCEMENT_CATEGORIES } from './announcement.dto.js';

export class KeyDateInput {
  @ApiProperty({ example: 'Final sınavları', maxLength: 40 })
  @IsString()
  @Length(1, 40)
  label: string;

  @ApiProperty({ example: '5–16 Oca 2027', maxLength: 40 })
  @IsString()
  @Length(1, 40)
  value: string;
}

export class AttachmentInput {
  @ApiProperty({ example: 'Final_Programi.pdf', maxLength: 80 })
  @IsString()
  @Length(1, 80)
  name: string;

  @ApiProperty({ example: 'https://www.firat.edu.tr/files/final-programi.pdf' })
  @IsUrl(
    { require_protocol: true, protocols: ['https'] },
    { message: 'Ek adresi https:// ile başlamalı' },
  )
  url: string;
}

export class CreateAnnouncementDto {
  @ApiProperty({ minLength: 5, maxLength: 140 })
  @IsString()
  @Length(5, 140)
  title: string;

  @ApiProperty({ minLength: 10, maxLength: 10000, description: 'Paragrafları boş satırla ayırın' })
  @IsString()
  @Length(10, 10000)
  body: string;

  @ApiProperty({ enum: ANNOUNCEMENT_CATEGORIES, enumName: 'AnnouncementCategory' })
  @IsIn(ANNOUNCEMENT_CATEGORIES)
  category: AnnouncementCategory;

  @ApiProperty({ example: 'Öğrenci İşleri', minLength: 2, maxLength: 80 })
  @IsString()
  @Length(2, 80)
  unit: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Boş: taslak. Şimdi veya geçmiş: hemen yayında. Gelecek: o anda yayına girer.',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  publishedAt?: string | null;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  @IsOptional()
  @IsISO8601({ strict: true })
  expiresAt?: string | null;

  @ApiPropertyOptional({ type: KeyDateInput, isArray: true, maxItems: 8 })
  @IsOptional()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => KeyDateInput)
  keyDates?: KeyDateInput[];

  @ApiPropertyOptional({ type: AttachmentInput, isArray: true, maxItems: 5 })
  @IsOptional()
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => AttachmentInput)
  attachments?: AttachmentInput[];

  @ApiPropertyOptional({
    default: false,
    description:
      'Yayına girince bildirim gönder: herkese (bölüm duyurusunda yalnızca o bölümün öğrencilerine)',
  })
  @IsOptional()
  @IsBoolean()
  notify?: boolean;
}
