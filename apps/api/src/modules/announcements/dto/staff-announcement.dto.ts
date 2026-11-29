import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateAnnouncementDto } from './create-announcement.dto.js';

/**
 * Personelin bölüm duyurusu. Birim (bölüm adı) ve hedef bölüm yazanın profilinden gelir;
 * sabitleme ve herkese bildirim yalnızca yöneticide.
 */
export class CreateStaffAnnouncementDto extends OmitType(CreateAnnouncementDto, [
  'unit',
  'isPinned',
  'notify',
] as const) {
  @ApiPropertyOptional({
    default: false,
    description: 'Yayına girince bölümün öğrencilerine bildirim gönder',
  })
  @IsOptional()
  @IsBoolean()
  notify?: boolean;
}

export class UpdateStaffAnnouncementDto extends PartialType(CreateStaffAnnouncementDto) {}
